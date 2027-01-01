"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiDownload,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiSmartphone,
  FiRotateCcw,
} from "react-icons/fi";
import Link from "next/link";
import { toast } from "sonner";
import { downloadCsv } from "@/lib/download-csv";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { ExpenseDetailsModal } from "./expense-details-modal";
import { EXPENSE_CATEGORIES } from "@/lib/validations/expense";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateIST, formatTimeIST } from "@/lib/date-utils";
import type { ExpenseRow, UserRow } from "@/types";

interface ExpenseSummary {
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  count: number;
}

interface ExpenseListSectionProps {
  mode: "owner" | "partner" | "worker";
  title?: string;
  subtitle?: string;
  defaultPeriod?: "today" | "yesterday" | "week" | "month" | "all";
  todayOnly?: boolean;
  viewAllHref?: string;
  refreshTrigger?: number;
  onDataChanged?: () => void;
  limit?: number;
}

export function ExpenseListSection({
  mode,
  title = mode === "owner" ? "Expense History" : "My Expense History",
  subtitle,
  defaultPeriod = "all",
  todayOnly = false,
  viewAllHref,
  refreshTrigger = 0,
  onDataChanged,
  limit = 15,
}: ExpenseListSectionProps) {
  const [expenses, setExpenses] = useState<ExpenseRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [summary, setSummary] = useState<ExpenseSummary>({
    totalAmount: 0,
    cashAmount: 0,
    upiAmount: 0,
    count: 0,
  });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [viewing, setViewing] = useState<ExpenseRow | null>(null);

  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("all");
  const [category, setCategory] = useState("all");
  const [paymentMethod, setPaymentMethod] = useState("all");
  const [period, setPeriod] = useState<string>(todayOnly ? "today" : defaultPeriod);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (mode !== "owner") return;
    fetch("/api/users")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setUsers(j.users ?? []))
      .catch(() => { });
  }, [mode]);

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (search.trim()) sp.set("search", search.trim());
    if (mode === "owner" && userId !== "all") sp.set("userId", userId);
    if (category !== "all") sp.set("category", category);
    if (paymentMethod !== "all") sp.set("paymentMethod", paymentMethod);

    if (todayOnly) {
      sp.set("period", "today");
    } else if (dateFrom && dateTo) {
      sp.set("dateFrom", dateFrom);
      sp.set("dateTo", dateTo);
    } else if (period !== "all") {
      sp.set("period", period);
    }

    sp.set("sort", sort);
    sp.set("page", String(page));
    sp.set("limit", String(limit));
    return sp;
  }, [search, mode, userId, category, paymentMethod, todayOnly, dateFrom, dateTo, period, sort, page, limit]);

  const load = useCallback(() => {
    setExpenses(null);
    fetch(`/api/expenses?${buildParams().toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load expenses.");
        return j;
      })
      .then((j) => {
        setExpenses(j.expenses ?? []);
        setTotal(j.total ?? 0);
        setTotalPages(j.totalPages ?? 1);
        if (j.summary) setSummary(j.summary);
      })
      .catch((err) => {
        setExpenses([]);
        toast.error(err instanceof Error ? err.message : "Failed to load expenses.");
      });
  }, [buildParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshTrigger]);

  async function exportCsv() {
    const sp = buildParams();
    sp.set("format", "csv");
    sp.delete("page");
    sp.delete("limit");
    await downloadCsv(`/api/expenses?${sp.toString()}`, "expenses-export.csv");
  }

  function clearFilters() {
    setSearch("");
    setUserId("all");
    setCategory("all");
    setPaymentMethod("all");
    setPeriod(todayOnly ? "today" : defaultPeriod);
    setDateFrom("");
    setDateTo("");
    setSort("newest");
    setPage(1);
  }

  function handleMutated() {
    load();
    onDataChanged?.();
  }

  const colCount = mode === "owner" ? 9 : 7;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">
            {subtitle ?? `${total} expense${total === 1 ? "" : "s"} matching your filters.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card/60 px-3 py-1.5 text-xs">
            <span className="text-muted-foreground">Total:</span>
            <span className="font-semibold text-danger">
              {paiseToRupeesDisplay(summary.totalAmount)}
            </span>
            <span className="text-muted-foreground">| Cash:</span>
            <span className="font-medium text-success">
              {paiseToRupeesDisplay(summary.cashAmount)}
            </span>
            <span className="text-muted-foreground">| UPI:</span>
            <span className="font-medium text-primary">
              {paiseToRupeesDisplay(summary.upiAmount)}
            </span>
          </div>
          {viewAllHref && (
            <Button asChild size="sm">
              <Link href={viewAllHref}>View All</Link>
            </Button>
          )}
          {mode === "owner" && (
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <FiDownload className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            placeholder={
              mode === "owner"
                ? "Search title, note, username..."
                : "Search expense title or note..."
            }
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />

          <Select
            value={category}
            onValueChange={(v) => {
              setPage(1);
              setCategory(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {EXPENSE_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={paymentMethod}
            onValueChange={(v) => {
              setPage(1);
              setPaymentMethod(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Payment Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payment methods</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="upi">UPI</SelectItem>
            </SelectContent>
          </Select>

          {mode === "owner" ? (
            <Select
              value={userId}
              onValueChange={(v) => {
                setPage(1);
                setUserId(v);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All users</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Select
              value={sort}
              onValueChange={(v) => {
                setPage(1);
                setSort(v);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sort order" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
              </SelectContent>
            </Select>
          )}

          {!todayOnly && (
            <Select
              value={period}
              onValueChange={(v) => {
                setPage(1);
                setDateFrom("");
                setDateTo("");
                setPeriod(v);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Date Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">Last 7 Days</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          )}

          {!todayOnly && (
            <Input
              type="date"
              aria-label="From date"
              value={dateFrom}
              onChange={(e) => {
                setPage(1);
                setDateFrom(e.target.value);
              }}
            />
          )}

          {!todayOnly && (
            <Input
              type="date"
              aria-label="To date"
              value={dateTo}
              onChange={(e) => {
                setPage(1);
                setDateTo(e.target.value);
              }}
            />
          )}

          <div className="flex items-center gap-2">
            {mode === "owner" && (
              <Select
                value={sort}
                onValueChange={(v) => {
                  setPage(1);
                  setSort(v);
                }}
              >
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="oldest">Oldest</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="shrink-0 gap-1.5"
            >
              <FiRotateCcw className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Expense</TableHead>
                  <TableHead>Category</TableHead>
                  {mode === "owner" && <TableHead>Created By</TableHead>}
                  {mode === "owner" && <TableHead>Username</TableHead>}
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses === null ? (
                  <TableRow>
                    <TableCell colSpan={colCount} className="py-8 text-center">
                      <Skeleton loaderKey="expenseListTable" variant="inline" />
                    </TableCell>
                  </TableRow>
                ) : expenses.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={colCount}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No expenses found matching your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  expenses.map((exp) => (
                    <TableRow
                      key={exp._id}
                      onClick={() => setViewing(exp)}
                      className="cursor-pointer transition-colors hover:bg-white/5"
                    >
                      <TableCell className="whitespace-nowrap">
                        <p className="text-sm font-medium text-foreground">{exp.title}</p>
                        {exp.description && (
                          <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                            {exp.description}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="outline">{exp.category}</Badge>
                      </TableCell>
                      {mode === "owner" && (
                        <TableCell className="whitespace-nowrap text-sm">
                          {exp.createdByName}
                        </TableCell>
                      )}
                      {mode === "owner" && (
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          @{exp.createdByUsername}
                        </TableCell>
                      )}
                      <TableCell className="whitespace-nowrap text-right text-sm font-semibold text-danger">
                        {paiseToRupeesDisplay(exp.amount)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={exp.paymentMethod === "cash" ? "success" : "default"}
                          className="gap-1"
                        >
                          {exp.paymentMethod === "cash" ? (
                            <FiCreditCard className="h-3 w-3" />
                          ) : (
                            <FiSmartphone className="h-3 w-3" />
                          )}
                          {exp.paymentMethod.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateIST(exp.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatTimeIST(exp.createdAt)}
                      </TableCell>
                      <TableCell
                        className="whitespace-nowrap text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewing(exp)}
                          aria-label={`View ${exp.title}`}
                        >
                          <FiEye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          Page {page} of {totalPages} · {total} total record{total === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <FiChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
            <FiChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <ExpenseDetailsModal
        expense={viewing}
        mode={mode}
        onClose={() => setViewing(null)}
        onUpdated={handleMutated}
        onDeleted={handleMutated}
      />
    </div>
  );
}