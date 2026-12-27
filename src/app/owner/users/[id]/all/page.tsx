"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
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
import { EntryDetailsModal } from "@/components/entries/entry-details-modal";
import { TransactionDetailsModal } from "@/components/transactions/transaction-details-modal";
import { ExpenseDetailsModal } from "@/components/expenses/expense-details-modal";
import { cn, paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { UserRow, EntryRow, TransactionRow, ExpenseRow, ServiceRow } from "@/types";

type ActivityTab = "entry" | "transaction" | "expense";
type FormTypeFilter = "all" | "shared" | "non-shared";

interface TabState<T> {
    items: T[] | null;
    total: number;
    page: number;
    totalPages: number;
    loading: boolean;
}

const PAGE_LIMIT = 20;

export default function UserAllActivityPage() {
    const params = useParams<{ id: string }>();
    const userId = params.id;
    const searchParams = useSearchParams();
    const tabParam = searchParams.get("tab");
    const initialTab: ActivityTab = tabParam === "transaction" || tabParam === "expense" ? tabParam : "entry";
    const [user, setUser] = useState<UserRow | null>(null);
    const [services, setServices] = useState<ServiceRow[]>([]);
    const [activeTab, setActiveTab] = useState<ActivityTab>(initialTab);
    const [entryFormType, setEntryFormType] = useState<FormTypeFilter>("all");
    const [viewingEntry, setViewingEntry] = useState<EntryRow | null>(null);
    const [viewingTransaction, setViewingTransaction] = useState<TransactionRow | null>(null);
    const [viewingExpense, setViewingExpense] = useState<ExpenseRow | null>(null);

    const [entryState, setEntryState] = useState<TabState<EntryRow>>({
        items: null,
        total: 0,
        page: 1,
        totalPages: 1,
        loading: initialTab === "entry",
    });

    const [transactionState, setTransactionState] = useState<TabState<TransactionRow>>({
        items: null,
        total: 0,
        page: 1,
        totalPages: 1,
        loading: initialTab === "transaction",
    });

    const [expenseState, setExpenseState] = useState<TabState<ExpenseRow>>({
        items: null,
        total: 0,
        page: 1,
        totalPages: 1,
        loading: initialTab === "expense",
    });

    const [loadedTabs, setLoadedTabs] = useState<Record<ActivityTab, boolean>>({
        entry: false,
        transaction: false,
        expense: false,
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
                toast.error(err instanceof Error ? err.message : "User not found.");
            });
    }, [userId]);

    const loadEntries = useCallback(
        (page = 1, formType: FormTypeFilter = entryFormType) => {
            setEntryState((prev) => ({ ...prev, loading: true }));
            const sp = new URLSearchParams({
                userId,
                page: String(page),
                limit: String(PAGE_LIMIT),
            });
            if (formType !== "all") {
                sp.set("serviceType", formType);
            }

            fetch(`/api/entries?${sp.toString()}`)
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
                        loading: false,
                    });
                })
                .catch(() => {
                    setEntryState((prev) => ({ ...prev, items: [], loading: false }));
                });
        },
        [userId, entryFormType]
    );

    const loadTransactions = useCallback(
        (page = 1) => {
            setTransactionState((prev) => ({ ...prev, loading: true }));
            fetch(`/api/transactions?userId=${userId}&page=${page}&limit=${PAGE_LIMIT}`)
                .then(async (r) => {
                    const j = await r.json();
                    if (!r.ok) throw new Error(j.error ?? "Failed to load transactions.");
                    return j;
                })
                .then((j) => {
                    setTransactionState({
                        items: j.transactions ?? [],
                        total: j.total ?? 0,
                        page: j.page ?? page,
                        totalPages: j.totalPages ?? 1,
                        loading: false,
                    });
                })
                .catch(() => {
                    setTransactionState((prev) => ({ ...prev, items: [], loading: false }));
                });
        },
        [userId]
    );

    const loadExpenses = useCallback(
        (page = 1) => {
            setExpenseState((prev) => ({ ...prev, loading: true }));
            fetch(`/api/expenses?userId=${userId}&page=${page}&limit=${PAGE_LIMIT}`)
                .then(async (r) => {
                    const j = await r.json();
                    if (!r.ok) throw new Error(j.error ?? "Failed to load expenses.");
                    return j;
                })
                .then((j) => {
                    setExpenseState({
                        items: j.expenses ?? [],
                        total: j.total ?? 0,
                        page: j.page ?? page,
                        totalPages: j.totalPages ?? 1,
                        loading: false,
                    });
                })
                .catch(() => {
                    setExpenseState((prev) => ({ ...prev, items: [], loading: false }));
                });
        },
        [userId]
    );

    useEffect(() => {
        loadUser();
        setLoadedTabs({
            entry: initialTab === "entry",
            transaction: initialTab === "transaction",
            expense: initialTab === "expense",
        });

        if (initialTab === "transaction") {
            loadTransactions(1);
        } else if (initialTab === "expense") {
            loadExpenses(1);
        } else {
            loadEntries(1);
        }

        fetch("/api/services")
            .then((r) => (r.ok ? r.json() : Promise.reject()))
            .then((j) => setServices(j.services ?? []))
            .catch(() => { });
    }, [userId, initialTab]);

    function handleTabChange(nextTab: ActivityTab) {
        setActiveTab(nextTab);
        if (loadedTabs[nextTab]) return;

        setLoadedTabs((prev) => ({ ...prev, [nextTab]: true }));
        if (nextTab === "entry") {
            loadEntries(1);
        } else if (nextTab === "transaction") {
            loadTransactions(1);
        } else if (nextTab === "expense") {
            loadExpenses(1);
        }
    }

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
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Link
                        href={`/owner/users/${userId}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                    >
                        <FiArrowLeft className="h-3.5 w-3.5" />
                        Back
                    </Link>
                    <div>
                        <h1 className="font-headline text-lg font-bold text-foreground">
                            {user ? `${user.name} — All Activity` : "All Activity"}
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Showing all entries, transactions, and expenses (20 per page)
                        </p>
                    </div>
                </div>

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
                                onClick={() => handleTabChange(item.key)}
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

            {/* ENTRY TAB */}
            {activeTab === "entry" && (
                <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-title text-lg font-semibold text-foreground">
                            All Entries
                        </h2>
                        <select
                            aria-label="Form Type"
                            value={entryFormType}
                            onChange={(e) => {
                                const next = e.target.value as FormTypeFilter;
                                setEntryFormType(next);
                                loadEntries(1, next);
                            }}
                            className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="all">All Form Types</option>
                            <option value="shared">Shared</option>
                            <option value="non-shared">Non-shared</option>
                        </select>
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
                                No entries found for this user.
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
                                                {user?.role !== "worker" && (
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
                                                    {user?.role !== "worker" && (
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
                                    onPageChange={(p) => loadEntries(p)}
                                />
                            </>
                        )}
                    </div>
                </section>
            )}

            {/* TRANSACTION TAB */}
            {activeTab === "transaction" && (
                <section className="space-y-4">
                    <h2 className="font-title text-lg font-semibold text-foreground">
                        All Transactions
                    </h2>
                    <div className="glass-card overflow-hidden">
                        {transactionState.loading || !transactionState.items ? (
                            <div className="space-y-2 p-5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-12 rounded-md" />
                                ))}
                            </div>
                        ) : transactionState.items.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                No transactions found for this user.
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

            {/* EXPENSE TAB */}
            {activeTab === "expense" && (
                <section className="space-y-4">
                    <h2 className="font-title text-lg font-semibold text-foreground">
                        All Expenses
                    </h2>
                    <div className="glass-card overflow-hidden">
                        {expenseState.loading || !expenseState.items ? (
                            <div className="space-y-2 p-5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-12 rounded-md" />
                                ))}
                            </div>
                        ) : expenseState.items.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                No expenses found for this user.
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
                onUpdated={() => loadEntries(entryState.page)}
                onDeleted={() => loadEntries(entryState.page)}
            />

            <TransactionDetailsModal
                transaction={viewingTransaction}
                canEdit
                onClose={() => setViewingTransaction(null)}
                onUpdated={() => loadTransactions(transactionState.page)}
                onDeleted={() => loadTransactions(transactionState.page)}
            />

            <ExpenseDetailsModal
                expense={viewingExpense}
                mode="owner"
                onClose={() => setViewingExpense(null)}
                onUpdated={() => loadExpenses(expenseState.page)}
                onDeleted={() => loadExpenses(expenseState.page)}
            />
        </div>
    );
}

function PaginationBar({
    page,
    totalPages,
    total,
    loading,
    onPageChange,
}: {
    page: number;
    totalPages: number;
    total: number;
    loading: boolean;
    onPageChange: (nextPage: number) => void;
}) {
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