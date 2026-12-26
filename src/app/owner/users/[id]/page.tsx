"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FiArrowLeft,
  FiChevronLeft,
  FiChevronRight,
  FiEye,
  FiFileText,
  FiRepeat,
  FiTrendingDown,
} from "react-icons/fi";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import { EntryDetailsModal } from "@/components/entries/entry-details-modal";
import { TransactionDetailsModal } from "@/components/transactions/transaction-details-modal";
import { ExpenseDetailsModal } from "@/components/expenses/expense-details-modal";
import { cn, paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateIST, formatDateTimeIST } from "@/lib/date-utils";
import type { UserRow, EntryRow, TransactionRow, ExpenseRow, ServiceRow } from "@/types";

type ActivityTab = "entry" | "transaction" | "expense";

interface EntrySummary {
  totalEntries: number;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  partnerShare?: number;
  ownerShare?: number;
}

interface TransactionSummary {
  totalTransactions: number;
  cashToUpiCount: number;
  paybingoCount: number;
  totalAmount: number;
  cashToUpiAmount: number;
  paybingoAmount: number;
  totalCharge: number;
  cashCharge: number;
  upiCharge: number;
}

interface ExpenseSummary {
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  count: number;
}

interface TabState<T, S> {
  items: T[] | null;
  total: number;
  page: number;
  totalPages: number;
  summary: S | null;
  loading: boolean;
}

const PAGE_LIMIT = 50;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function UserProfilePage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;

  const [user, setUser] = useState<UserRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [toggling, setToggling] = useState(false);

  const [activeTab, setActiveTab] = useState<ActivityTab>("entry");
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [viewingEntry, setViewingEntry] = useState<EntryRow | null>(null);
  const [viewingTransaction, setViewingTransaction] = useState<TransactionRow | null>(null);
  const [viewingExpense, setViewingExpense] = useState<ExpenseRow | null>(null);
  const [todayTransactionSummary, setTodayTransactionSummary] = useState<TransactionSummary | null>(null);
  const [todayExpenseSummary, setTodayExpenseSummary] = useState<ExpenseSummary | null>(null);

  const [entryState, setEntryState] = useState<TabState<EntryRow, EntrySummary>>({
    items: null,
    total: 0,
    page: 1,
    totalPages: 1,
    summary: null,
    loading: true,
  });

  const [transactionState, setTransactionState] = useState<
    TabState<TransactionRow, TransactionSummary>
  >({
    items: null,
    total: 0,
    page: 1,
    totalPages: 1,
    summary: null,
    loading: true,
  });

  const [expenseState, setExpenseState] = useState<
    TabState<ExpenseRow, ExpenseSummary>
  >({
    items: null,
    total: 0,
    page: 1,
    totalPages: 1,
    summary: null,
    loading: true,
  });

  const loadUser = useCallback(() => {
    fetch(`/api/users/${userId}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "User not found.");
        return j;
      })
      .then((j) => setUser(j.user ?? null))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "User not found.";
        setError(msg);
        toast.error(msg);
      });
  }, [userId]);

  const loadEntries = useCallback(
    (page = 1) => {
      setEntryState((prev) => ({ ...prev, loading: true }));
      fetch(`/api/entries?userId=${userId}&page=${page}&limit=${PAGE_LIMIT}`)
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error ?? "Failed to load entries.");
          return j;
        })
        .then((j) => {
          setEntryState({
            items: j.entries ?? [],
            total: j.total ?? 0,
            page: j.page ?? page,
            totalPages: j.totalPages ?? 1,
            summary: j.summary ?? null,
            loading: false,
          });
        })
        .catch(() => {
          setEntryState((prev) => ({
            ...prev,
            items: [],
            loading: false,
          }));
        });
    },
    [userId]
  );

  const loadTransactions = useCallback(
    (page = 1) => {
      setTransactionState((prev) => ({ ...prev, loading: true }));
      Promise.all([
        fetch(`/api/transactions?userId=${userId}&page=${page}&limit=${PAGE_LIMIT}`).then(
          async (r) => {
            const j = await r.json();
            if (!r.ok) throw new Error(j.error ?? "Failed to load transactions.");
            return j;
          }
        ),
        fetch(`/api/transactions?userId=${userId}&period=today&page=1&limit=1`).then(
          async (r) => {
            if (!r.ok) return null;
            return r.json();
          }
        ),
      ])
        .then(([j, todayJson]) => {
          setTransactionState({
            items: j.transactions ?? [],
            total: j.total ?? 0,
            page: j.page ?? page,
            totalPages: j.totalPages ?? 1,
            summary: j.summary ?? null,
            loading: false,
          });
          setTodayTransactionSummary(todayJson?.summary ?? null);
        })
        .catch(() => {
          setTransactionState((prev) => ({
            ...prev,
            items: [],
            loading: false,
          }));
        });
    },
    [userId]
  );

  const loadExpenses = useCallback(
    (page = 1) => {
      setExpenseState((prev) => ({ ...prev, loading: true }));
      Promise.all([
        fetch(`/api/expenses?userId=${userId}&page=${page}&limit=${PAGE_LIMIT}`).then(
          async (r) => {
            const j = await r.json();
            if (!r.ok) throw new Error(j.error ?? "Failed to load expenses.");
            return j;
          }
        ),
        fetch(`/api/expenses?userId=${userId}&period=today&page=1&limit=1`).then(
          async (r) => {
            if (!r.ok) return null;
            return r.json();
          }
        ),
      ])
        .then(([j, todayJson]) => {
          setExpenseState({
            items: j.expenses ?? [],
            total: j.total ?? 0,
            page: j.page ?? page,
            totalPages: j.totalPages ?? 1,
            summary: j.summary ?? null,
            loading: false,
          });
          setTodayExpenseSummary(todayJson?.summary ?? null);
        })
        .catch(() => {
          setExpenseState((prev) => ({
            ...prev,
            items: [],
            loading: false,
          }));
        });
    },
    [userId]
  );

  useEffect(() => {
    loadUser();
    loadEntries(1);
    loadTransactions(1);
    loadExpenses(1);
    fetch("/api/services")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setServices(j.services ?? []))
      .catch(() => { });
  }, [loadUser, loadEntries, loadTransactions, loadExpenses]);

  async function handleToggleActive() {
    if (!user) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (res.ok) {
        toast.success(user.isActive ? "User deactivated." : "User activated.");
        loadUser();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error ?? "Could not update user.");
      }
    } catch {
      toast.error("Could not update user.");
    } finally {
      setToggling(false);
    }
  }

  const joinedLabel = user?.createdAt ? formatDateIST(user.createdAt) : "Joining Date";

  const tabs: {
    key: ActivityTab;
    label: string;
    count: number | null;
    icon: typeof FiFileText;
  }[] = [
      {
        key: "entry",
        label: "Entry",
        count: entryState.items !== null ? entryState.total : null,
        icon: FiFileText,
      },
      {
        key: "transaction",
        label: "Transaction",
        count: transactionState.items !== null ? transactionState.total : null,
        icon: FiRepeat,
      },
      {
        key: "expense",
        label: "Expense",
        count: expenseState.items !== null ? expenseState.total : null,
        icon: FiTrendingDown,
      },
    ];

  return (
    <div className="space-y-6">
      {/* Back Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/owner/users"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <FiArrowLeft className="h-3.5 w-3.5" />
          Users
        </Link>

        {/* Top Activity Switcher Buttons */}
        <div
          className="inline-flex w-full max-w-full overflow-x-auto scrollbar-thin rounded-md border border-border bg-card/80 p-1 sm:w-fit"
          role="tablist"
          aria-label="User activity type"
        >
          {tabs.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(item.key)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  isSelected
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.count !== null && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error ? (
        <div className="glass-card py-12 text-center text-sm text-danger">
          {error}
        </div>
      ) : !user ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-lg" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Profile Header Card */}
          <section className="glass-card flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "flex h-16 w-16 shrink-0 items-center justify-center rounded-full font-headline text-xl font-semibold",
                  !user.isActive
                    ? "bg-muted text-muted-foreground"
                    : user.role === "partner"
                      ? "border border-primary/40 bg-primary/20 text-foreground"
                      : "border border-secondary/40 bg-secondary/15 text-secondary"
                )}
              >
                {getInitials(user.name)}
              </div>

              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
                    {user.name}
                  </h1>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                      user.role === "partner"
                        ? "border border-primary/40 bg-primary/20 text-foreground"
                        : "border border-secondary/40 bg-secondary/15 text-secondary"
                    )}
                  >
                    {user.role}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      user.isActive
                        ? "border border-success/40 bg-success/15 text-success"
                        : "border border-danger/40 bg-danger/15 text-danger"
                    )}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <p className="font-mono text-xs text-muted-foreground">
                  @{user.username || "—"} · {user.mobile} · {user.email}
                </p>

                <p className="text-xs text-muted-foreground">
                  {user.address || "No address provided"} · Joined{" "}
                  {formatDateTimeIST(user.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="rounded-md border border-border bg-muted px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/50"
              >
                Reset Password
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggleActive}
                className={cn(
                  "rounded-md px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50",
                  user.isActive
                    ? "border border-border bg-muted text-warning hover:border-warning/50"
                    : "border border-success/40 bg-success/15 text-success hover:bg-success/25"
                )}
              >
                {user.isActive ? "Deactivate" : "Activate"}
              </button>
            </div>
          </section>

          {/* Selected Tab: ENTRY */}
          {activeTab === "entry" && (
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-title text-lg font-semibold text-foreground">
                    All Entries
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Showing all entries from {joinedLabel} till now
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Total: {entryState.total}
                </span>
              </div>

              {/* All-Time Entry Summary */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Total Entries Amount
                  </span>
                  <span className="font-headline text-2xl font-bold text-success tabular-nums">
                    {paiseToRupeesDisplay(entryState.summary?.totalAmount ?? 0)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {entryState.summary?.totalEntries ?? 0} total entries
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Cash / UPI Breakdown
                  </span>
                  <span className="font-headline text-lg font-bold text-foreground tabular-nums">
                    {paiseToRupeesDisplay(entryState.summary?.cashAmount ?? 0)} Cash
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    UPI: {paiseToRupeesDisplay(entryState.summary?.upiAmount ?? 0)}
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Today's Collection
                  </span>
                  <span className="font-headline text-2xl font-bold text-foreground tabular-nums">
                    {paiseToRupeesDisplay(user.todayCollection ?? 0)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Month: {paiseToRupeesDisplay(user.thisMonthCollection ?? 0)}
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Owner Share (All-Time)
                  </span>
                  <span className="font-headline text-2xl font-bold text-primary tabular-nums">
                    {paiseToRupeesDisplay(entryState.summary?.ownerShare ?? 0)}
                  </span>
                  {user.role !== "worker" && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Partner:{" "}
                      {paiseToRupeesDisplay(entryState.summary?.partnerShare ?? 0)}
                    </span>
                  )}
                </article>
              </div>

              <div className="glass-card overflow-hidden">
                {entryState.loading || !entryState.items ? (
                  <div className="space-y-2 p-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 rounded-md" />
                    ))}
                  </div>
                ) : entryState.items.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No entries from this user yet.
                  </p>
                ) : (
                  <>
                    <div className="w-full overflow-x-auto scrollbar-thin">
                      <table className="w-full min-w-[760px] border-collapse text-left">
                        <thead className="border-b border-border bg-muted/60">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Entry ID
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Service
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Customer Ref
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Method
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Amount
                            </th>
                            {user.role !== "worker" && (
                              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Partner Share
                              </th>
                            )}
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Owner Share
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Time (IST)
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 tabular-nums">
                          {entryState.items.map((e) => (
                            <tr
                              key={e._id}
                              onClick={() => setViewingEntry(e)}
                              className="cursor-pointer transition-colors hover:bg-muted/40"
                            >
                              <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                                #{e._id.slice(-6).toUpperCase()}
                              </td>
                              <td className="px-4 py-3.5 text-sm font-medium text-foreground">
                                {e.serviceName}
                              </td>
                              <td className="px-4 py-3.5 text-sm text-muted-foreground">
                                {e.formName || "—"}
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={cn(
                                    "rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase",
                                    e.paymentMethod === "cash"
                                      ? "border border-success/40 bg-success/15 text-success"
                                      : "border border-secondary/40 bg-secondary/15 text-secondary"
                                  )}
                                >
                                  {e.paymentMethod ?? "—"}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-success">
                                {paiseToRupeesDisplay(e.amount)}
                              </td>
                              {user.role !== "worker" && (
                                <td className="px-4 py-3.5 text-right font-mono text-sm text-primary">
                                  {paiseToRupeesDisplay(e.partnerShare)}
                                </td>
                              )}
                              <td className="px-4 py-3.5 text-right font-mono text-sm text-foreground">
                                {paiseToRupeesDisplay(e.ownerShare)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground">
                                {formatDateTimeIST(e.createdAt)}
                              </td>
                              <td
                                className="whitespace-nowrap px-4 py-3.5 text-right"
                                onClick={(ev) => ev.stopPropagation()}
                              >
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setViewingEntry(e)}
                                  aria-label={`View ${e.serviceName}`}
                                >
                                  <FiEye className="h-4 w-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <PaginationBar
                      page={entryState.page}
                      totalPages={entryState.totalPages}
                      total={entryState.total}
                      loading={entryState.loading}
                      onPageChange={loadEntries}
                    />
                  </>
                )}
              </div>
            </section>
          )}

          {/* Selected Tab: TRANSACTION */}
          {activeTab === "transaction" && (
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-title text-lg font-semibold text-foreground">
                    All Transactions
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Showing all transactions from {joinedLabel} till now
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Total: {transactionState.total}
                </span>
              </div>

              {/* All-Time Transaction Summary */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Total Transaction Volume
                  </span>
                  <span className="font-headline text-2xl font-bold text-foreground tabular-nums">
                    {paiseToRupeesDisplay(
                      transactionState.summary?.totalAmount ?? 0
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {transactionState.summary?.totalTransactions ?? 0} total
                    transactions
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Total Service Charges
                  </span>
                  <span className="font-headline text-2xl font-bold text-success tabular-nums">
                    {paiseToRupeesDisplay(
                      transactionState.summary?.totalCharge ?? 0
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Cash:{" "}
                    {paiseToRupeesDisplay(
                      transactionState.summary?.cashCharge ?? 0
                    )}{" "}
                    · UPI:{" "}
                    {paiseToRupeesDisplay(
                      transactionState.summary?.upiCharge ?? 0
                    )}
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Cash to UPI
                  </span>
                  <span className="font-headline text-2xl font-bold text-primary tabular-nums">
                    {paiseToRupeesDisplay(
                      transactionState.summary?.cashToUpiAmount ?? 0
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {transactionState.summary?.cashToUpiCount ?? 0} transactions
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    PayBingo
                  </span>
                  <span className="font-headline text-2xl font-bold text-secondary tabular-nums">
                    {paiseToRupeesDisplay(
                      transactionState.summary?.paybingoAmount ?? 0
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {transactionState.summary?.paybingoCount ?? 0} transactions
                  </span>
                </article>
              </div>

              {/* Today's Transaction Summary */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Today&apos;s Stats
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s Transaction Volume
                    </span>
                    <span className="font-headline text-2xl font-bold text-foreground tabular-nums">
                      {paiseToRupeesDisplay(
                        todayTransactionSummary?.totalAmount ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {todayTransactionSummary?.totalTransactions ?? 0} transactions today
                    </span>
                  </article>

                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s Service Charges
                    </span>
                    <span className="font-headline text-2xl font-bold text-success tabular-nums">
                      {paiseToRupeesDisplay(
                        todayTransactionSummary?.totalCharge ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Cash:{" "}
                      {paiseToRupeesDisplay(
                        todayTransactionSummary?.cashCharge ?? 0
                      )}{" "}
                      · UPI:{" "}
                      {paiseToRupeesDisplay(
                        todayTransactionSummary?.upiCharge ?? 0
                      )}
                    </span>
                  </article>

                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s Cash to UPI
                    </span>
                    <span className="font-headline text-2xl font-bold text-primary tabular-nums">
                      {paiseToRupeesDisplay(
                        todayTransactionSummary?.cashToUpiAmount ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {todayTransactionSummary?.cashToUpiCount ?? 0} transactions today
                    </span>
                  </article>

                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s PayBingo
                    </span>
                    <span className="font-headline text-2xl font-bold text-secondary tabular-nums">
                      {paiseToRupeesDisplay(
                        todayTransactionSummary?.paybingoAmount ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {todayTransactionSummary?.paybingoCount ?? 0} transactions today
                    </span>
                  </article>
                </div>
              </div>

              <div className="glass-card overflow-hidden">
                {transactionState.loading || !transactionState.items ? (
                  <div className="space-y-2 p-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 rounded-md" />
                    ))}
                  </div>
                ) : transactionState.items.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No transactions from this user yet.
                  </p>
                ) : (
                  <>
                    <div className="w-full overflow-x-auto scrollbar-thin">
                      <table className="w-full min-w-[820px] border-collapse text-left">
                        <thead className="border-b border-border bg-muted/60">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Transaction ID
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Type
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              PayBingo ID
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Charge Method
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Amount
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Service Charge
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Time (IST)
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 tabular-nums">
                          {transactionState.items.map((t) => {
                            const isPayBingo = t.transactionType === "paybingo";
                            return (
                              <tr
                                key={t._id}
                                onClick={() => setViewingTransaction(t)}
                                className="cursor-pointer transition-colors hover:bg-muted/40"
                              >
                                <td className="px-4 py-3.5 font-mono text-xs font-semibold text-primary">
                                  {t.transactionId}
                                </td>
                                <td className="px-4 py-3.5">
                                  <span
                                    className={cn(
                                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                      isPayBingo
                                        ? "border border-secondary/40 bg-secondary/15 text-secondary"
                                        : "border border-primary/40 bg-primary/20 text-foreground"
                                    )}
                                  >
                                    {isPayBingo ? "PayBingo" : "Cash to UPI"}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                                  {t.paybingoTransactionId || "—"}
                                </td>
                                <td className="px-4 py-3.5">
                                  <span
                                    className={cn(
                                      "rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase",
                                      t.chargeMethod === "cash"
                                        ? "border border-success/40 bg-success/15 text-success"
                                        : "border border-secondary/40 bg-secondary/15 text-secondary"
                                    )}
                                  >
                                    {t.chargeMethod}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-foreground">
                                  {paiseToRupeesDisplay(t.amount)}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-success">
                                  {paiseToRupeesDisplay(t.charge)}
                                  {t.isChargeOverridden && (
                                    <span className="ml-1.5 rounded bg-warning/15 px-1 py-0.5 text-[10px] font-medium text-warning">
                                      Edited
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground">
                                  {formatDateTimeIST(t.createdAt)}
                                </td>
                                <td
                                  className="whitespace-nowrap px-4 py-3.5 text-right"
                                  onClick={(ev) => ev.stopPropagation()}
                                >
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setViewingTransaction(t)}
                                    aria-label={`View ${t.transactionId}`}
                                  >
                                    <FiEye className="h-4 w-4" />
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <PaginationBar
                      page={transactionState.page}
                      totalPages={transactionState.totalPages}
                      total={transactionState.total}
                      loading={transactionState.loading}
                      onPageChange={loadTransactions}
                    />
                  </>
                )}
              </div>
            </section>
          )}

          {/* Selected Tab: EXPENSE */}
          {activeTab === "expense" && (
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-title text-lg font-semibold text-foreground">
                    All Expenses
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Showing all expenses from {joinedLabel} till now
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Total: {expenseState.total}
                </span>
              </div>

              {/* All-Time & Monthly Expense Summary */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Total Expenses (All-Time)
                  </span>
                  <span className="font-headline text-2xl font-bold text-danger tabular-nums">
                    {paiseToRupeesDisplay(expenseState.summary?.totalAmount ?? 0)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {expenseState.summary?.count ?? 0} total expenses
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Cash / UPI Breakdown (All-Time)
                  </span>
                  <span className="font-headline text-lg font-bold text-foreground tabular-nums">
                    {paiseToRupeesDisplay(expenseState.summary?.cashAmount ?? 0)}{" "}
                    Cash
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    UPI:{" "}
                    {paiseToRupeesDisplay(expenseState.summary?.upiAmount ?? 0)}
                  </span>
                </article>

                <article className="glass-card flex flex-col gap-1.5 p-5">
                  <span className="text-xs font-semibold text-muted-foreground">
                    This Month&apos;s Expenses
                  </span>
                  <span className="font-headline text-2xl font-bold text-foreground tabular-nums">
                    {paiseToRupeesDisplay(user.thisMonthExpense ?? 0)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    Cash: {paiseToRupeesDisplay(user.thisMonthCashExpense ?? 0)}{" "}
                    · UPI: {paiseToRupeesDisplay(user.thisMonthUpiExpense ?? 0)}
                  </span>
                </article>
              </div>

              {/* Today's Expense Summary */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Today&apos;s Stats
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s Total Expenses
                    </span>
                    <span className="font-headline text-2xl font-bold text-warning tabular-nums">
                      {paiseToRupeesDisplay(
                        todayExpenseSummary?.totalAmount ?? user.todayExpense ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {todayExpenseSummary?.count ?? 0} expenses today
                    </span>
                  </article>

                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s Cash Expenses
                    </span>
                    <span className="font-headline text-2xl font-bold text-success tabular-nums">
                      {paiseToRupeesDisplay(
                        todayExpenseSummary?.cashAmount ?? user.todayCashExpense ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Paid in cash today
                    </span>
                  </article>

                  <article className="glass-card flex flex-col gap-1.5 p-5">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Today&apos;s UPI Expenses
                    </span>
                    <span className="font-headline text-2xl font-bold text-primary tabular-nums">
                      {paiseToRupeesDisplay(
                        todayExpenseSummary?.upiAmount ?? user.todayUpiExpense ?? 0
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Paid via UPI today
                    </span>
                  </article>
                </div>
              </div>

              <div className="glass-card overflow-hidden">
                {expenseState.loading || !expenseState.items ? (
                  <div className="space-y-2 p-5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 rounded-md" />
                    ))}
                  </div>
                ) : expenseState.items.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No expenses from this user yet.
                  </p>
                ) : (
                  <>
                    <div className="w-full overflow-x-auto scrollbar-thin">
                      <table className="w-full min-w-[760px] border-collapse text-left">
                        <thead className="border-b border-border bg-muted/60">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Expense ID
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Title
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Category
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Description
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Method
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Amount
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Time (IST)
                            </th>
                            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 tabular-nums">
                          {expenseState.items.map((ex) => (
                            <tr
                              key={ex._id}
                              onClick={() => setViewingExpense(ex)}
                              className="cursor-pointer transition-colors hover:bg-muted/40"
                            >
                              <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                                #{ex._id.slice(-6).toUpperCase()}
                              </td>
                              <td className="px-4 py-3.5 text-sm font-medium text-foreground">
                                {ex.title}
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                                  {ex.category}
                                </span>
                              </td>
                              <td className="max-w-[220px] truncate px-4 py-3.5 text-sm text-muted-foreground">
                                {ex.description || "—"}
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={cn(
                                    "rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase",
                                    ex.paymentMethod === "cash"
                                      ? "border border-success/40 bg-success/15 text-success"
                                      : "border border-secondary/40 bg-secondary/15 text-secondary"
                                  )}
                                >
                                  {ex.paymentMethod}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-danger">
                                {paiseToRupeesDisplay(ex.amount)}
                              </td>
                              <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground">
                                {formatDateTimeIST(ex.createdAt)}
                              </td>
                              <td
                                className="whitespace-nowrap px-4 py-3.5 text-right"
                                onClick={(ev) => ev.stopPropagation()}
                              >
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setViewingExpense(ex)}
                                  aria-label={`View ${ex.title}`}
                                >
                                  <FiEye className="h-4 w-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <PaginationBar
                      page={expenseState.page}
                      totalPages={expenseState.totalPages}
                      total={expenseState.total}
                      loading={expenseState.loading}
                      onPageChange={loadExpenses}
                    />
                  </>
                )}
              </div>
            </section>
          )}

          <EntryDetailsModal
            entry={viewingEntry}
            mode="owner"
            services={services}
            onClose={() => setViewingEntry(null)}
            onUpdated={() => {
              loadEntries(entryState.page);
              loadUser();
            }}
            onDeleted={() => {
              loadEntries(entryState.page);
              loadUser();
            }}
          />

          <TransactionDetailsModal
            transaction={viewingTransaction}
            canEdit
            onClose={() => setViewingTransaction(null)}
            onUpdated={() => {
              loadTransactions(transactionState.page);
              loadUser();
            }}
            onDeleted={() => {
              loadTransactions(transactionState.page);
              loadUser();
            }}
          />

          <ExpenseDetailsModal
            expense={viewingExpense}
            mode="owner"
            onClose={() => setViewingExpense(null)}
            onUpdated={() => {
              loadExpenses(expenseState.page);
              loadUser();
            }}
            onDeleted={() => {
              loadExpenses(expenseState.page);
              loadUser();
            }}
          />

          {/* Reset Password Modal */}
          <Dialog open={resetOpen} onOpenChange={setResetOpen}>
            <DialogContent className="max-w-md border-border bg-card">
              <DialogHeader className="border-b border-border pb-3">
                <DialogTitle className="font-headline text-xl font-semibold">
                  Reset Password
                </DialogTitle>
              </DialogHeader>
              <ResetPasswordForm
                userId={user._id}
                onSuccess={() => setResetOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  loading: boolean;
  onPageChange: (nextPage: number) => void;
}

function PaginationBar({
  page,
  totalPages,
  total,
  loading,
  onPageChange,
}: PaginationBarProps) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * PAGE_LIMIT + 1;
  const end = Math.min(page * PAGE_LIMIT, total);

  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground sm:flex-row">
      <span className="tabular-nums">
        Showing {start}–{end} of {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 font-semibold text-foreground transition-colors hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <span className="font-mono tabular-nums">
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 font-semibold text-foreground transition-colors hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
          <FiChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}