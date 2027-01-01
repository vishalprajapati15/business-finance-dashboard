"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FiDownload,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
  FiSmartphone,
  FiRotateCcw,
} from "react-icons/fi";
import { downloadCsv } from "@/lib/download-csv";
import { toast } from "sonner";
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
import { TransactionDetailsModal } from "./transaction-details-modal";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateIST, formatTimeIST } from "@/lib/date-utils";
import type { TransactionRow, UserRow } from "@/types";

interface FilteredSummary {
  totalTransactions: number;
  cashToUpiCount: number;
  paybingoCount: number;
  totalAmount: number;
  totalCharge: number;
  cashCharge: number;
  upiCharge: number;
}

interface TransactionListSectionProps {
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

export function TransactionListSection({
  mode,
  title = mode === "owner" ? "Transaction History" : "My Transaction History",
  subtitle,
  defaultPeriod = "all",
  todayOnly = false,
  viewAllHref,
  refreshTrigger = 0,
  onDataChanged,
  limit = 15,
}: TransactionListSectionProps) {
  const [transactions, setTransactions] = useState<TransactionRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [summary, setSummary] = useState<FilteredSummary>({
    totalTransactions: 0,
    cashToUpiCount: 0,
    paybingoCount: 0,
    totalAmount: 0,
    totalCharge: 0,
    cashCharge: 0,
    upiCharge: 0,
  });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [viewing, setViewing] = useState<TransactionRow | null>(null);

  const [search, setSearch] = useState("");
  const [transactionType, setTransactionType] = useState("all");
  const [chargeMethod, setChargeMethod] = useState("all");
  const [userId, setUserId] = useState("all");
  const [period, setPeriod] = useState<string>(defaultPeriod);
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
    if (transactionType !== "all") sp.set("transactionType", transactionType);
    if (chargeMethod !== "all") sp.set("chargeMethod", chargeMethod);
    if (mode === "owner" && userId !== "all") sp.set("userId", userId);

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
  }, [
    search,
    transactionType,
    chargeMethod,
    mode,
    userId,
    todayOnly,
    dateFrom,
    dateTo,
    period,
    sort,
    page,
    limit,
  ]);

  const load = useCallback(() => {
    setTransactions(null);
    fetch(`/api/transactions?${buildParams().toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load transactions.");
        return j;
      })
      .then((j) => {
        setTransactions(j.transactions ?? []);
        setTotal(j.total ?? 0);
        setTotalPages(j.totalPages ?? 1);
        if (j.summary) setSummary(j.summary);
      })
      .catch((err) => {
        setTransactions([]);
        toast.error(
          err instanceof Error ? err.message : "Failed to load transactions."
        );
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
    await downloadCsv(`/api/transactions?${sp.toString()}`, "transactions-export.csv");
  }

  function clearFilters() {
    setSearch("");
    setTransactionType("all");
    setChargeMethod("all");
    setUserId("all");
    setPeriod(defaultPeriod);
    setDateFrom("");
    setDateTo("");
    setSort("newest");
    setPage(1);
  }

  function handleMutated() {
    load();
    onDataChanged?.();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">
            {subtitle ??
              `${total} transaction${total === 1 ? "" : "s"} matching your filters.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card/60 px-3 py-1.5 text-xs">
            <span className="text-muted-foreground">Amount:</span>
            <span className="font-semibold text-foreground">
              {paiseToRupeesDisplay(summary.totalAmount)}
            </span>
            <span className="text-muted-foreground">| Charges:</span>
            <span className="font-semibold text-success">
              {paiseToRupeesDisplay(summary.totalCharge)}
            </span>
            <span className="text-muted-foreground">| Cash:</span>
            <span className="font-medium text-success">
              {paiseToRupeesDisplay(summary.cashCharge)}
            </span>
            <span className="text-muted-foreground">| UPI:</span>
            <span className="font-medium text-primary">
              {paiseToRupeesDisplay(summary.upiCharge)}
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
            placeholder="Search TXN ID, PayBingo ID, username..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
          />

          <Select
            value={transactionType}
            onValueChange={(v) => {
              setPage(1);
              setTransactionType(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Transaction Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="cash_to_upi">Cash to UPI</SelectItem>
              <SelectItem value="paybingo">PayBingo</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={chargeMethod}
            onValueChange={(v) => {
              setPage(1);
              setChargeMethod(v);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Charge Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All charge methods</SelectItem>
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
            <>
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

              <Input
                type="date"
                aria-label="From date"
                value={dateFrom}
                onChange={(e) => {
                  setPage(1);
                  setDateFrom(e.target.value);
                }}
              />

              <Input
                type="date"
                aria-label="To date"
                value={dateTo}
                onChange={(e) => {
                  setPage(1);
                  setDateTo(e.target.value);
                }}
              />
            </>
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
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Created By</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Charge</TableHead>
                  <TableHead>Charge Method</TableHead>
                  <TableHead>PayBingo TXN ID</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions === null ? (
                  <TableRow>
                    <TableCell colSpan={11} className="py-8 text-center">
                      <Skeleton loaderKey="transactionListTable" variant="inline" />
                    </TableCell>
                  </TableRow>
                ) : transactions.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={11}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No transactions found matching your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((txn) => (
                    <TableRow
                      key={txn._id}
                      onClick={() => setViewing(txn)}
                      className="cursor-pointer transition-colors hover:bg-white/5"
                    >
                      <TableCell className="whitespace-nowrap font-mono text-xs font-medium text-primary">
                        {txn.transactionId}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={
                            txn.transactionType === "paybingo"
                              ? "secondary"
                              : "default"
                          }
                        >
                          {txn.transactionType === "paybingo"
                            ? "PayBingo"
                            : "Cash to UPI"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {txn.createdByName}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        @{txn.createdByUsername}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right text-sm font-medium">
                        {paiseToRupeesDisplay(txn.amount)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right text-sm font-semibold text-success">
                        {paiseToRupeesDisplay(txn.charge)}
                        {txn.isChargeOverridden && (
                          <span className="ml-1 text-[10px] text-warning">*</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant={
                            txn.chargeMethod === "cash" ? "success" : "default"
                          }
                          className="gap-1"
                        >
                          {txn.chargeMethod === "cash" ? (
                            <FiCreditCard className="h-3 w-3" />
                          ) : (
                            <FiSmartphone className="h-3 w-3" />
                          )}
                          {txn.chargeMethod.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {txn.transactionType === "paybingo"
                          ? txn.paybingoTransactionId ?? "—"
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateIST(txn.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatTimeIST(txn.createdAt)}
                      </TableCell>
                      <TableCell
                        className="whitespace-nowrap text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewing(txn)}
                          aria-label={`View ${txn.transactionId}`}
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

      <TransactionDetailsModal
        transaction={viewing}
        canEdit={mode === "owner"}
        onClose={() => setViewing(null)}
        onUpdated={handleMutated}
        onDeleted={handleMutated}
      />
    </div>
  );
}