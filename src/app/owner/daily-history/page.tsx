"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FiCalendar,
  FiDollarSign,
  FiTrendingDown,
  FiTrendingUp,
  FiRepeat,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
  FiEye,
} from "react-icons/fi";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { StatCard } from "@/components/shared/stat-card";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatTimeIST } from "@/lib/date-utils";
import {
  EmailStatusBadge,
  ReportDetailsModal,
  type DailySummaryItem,
} from "@/components/daily-summaries/report-details";

interface DailySummaryResponse {
  dateFrom: string;
  dateTo: string;
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  totals: Omit<DailySummaryItem, "_id" | "dateKey" | "snapshotAt" | "source" | "reports">;
  items: DailySummaryItem[];
}

function formatDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-");
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

export default function OwnerDailyHistoryPage() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DailySummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<DailySummaryItem | null>(null);

  const load = useCallback(
    (targetPage: number, fromVal: string, toVal: string) => {
      setLoading(true);
      const sp = new URLSearchParams({
        page: String(targetPage),
        limit: "31",
      });
      if (fromVal) sp.set("dateFrom", fromVal);
      if (toVal) sp.set("dateTo", toVal);

      fetch(`/api/daily-summaries?${sp.toString()}`)
        .then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error ?? "Failed to load daily history.");
          return j as DailySummaryResponse;
        })
        .then((j) => {
          setError(null);
          setData(j);
          if (!fromVal) setDateFrom(j.dateFrom);
          if (!toVal) setDateTo(j.dateTo);
        })
        .catch((err) => {
          const msg = err instanceof Error ? err.message : "Failed to load daily history.";
          setError(msg);
          toast.error(msg);
        })
        .finally(() => setLoading(false));
    },
    []
  );

  useEffect(() => {
    load(1, "", "");
  }, [load]);

  const handleApply = () => {
    setPage(1);
    load(1, dateFrom, dateTo);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    load(nextPage, dateFrom, dateTo);
  };

  const handleExportCsv = async () => {
    const activeFrom = dateFrom || data?.dateFrom || "";
    const activeTo = dateTo || data?.dateTo || "";
    const sp = new URLSearchParams({ format: "csv" });
    if (activeFrom) sp.set("dateFrom", activeFrom);
    if (activeTo) sp.set("dateTo", activeTo);

    setExporting(true);
    try {
      const res = await fetch(`/api/daily-summaries?${sp.toString()}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error ?? "Failed to export CSV.");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `daily-shop-history-${activeFrom || "start"}-to-${activeTo || "today"}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV exported.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export CSV.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Daily Shop History</h1>
          <p className="text-sm text-muted-foreground">
            Owner-only end-of-day snapshots captured automatically at 11:30 PM IST.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
          <FiCalendar className="hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full sm:w-auto"
          />
          <span className="text-sm text-muted-foreground">to</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full sm:w-auto"
          />
          <Button variant="outline" className="flex-1 sm:flex-none" onClick={handleApply}>
            Apply
          </Button>
          <Button
            variant="secondary"
            className="flex-1 sm:flex-none"
            onClick={handleExportCsv}
            disabled={exporting || loading}
          >
            <FiDownload className="mr-1.5 h-4 w-4" />
            {exporting ? "Exporting..." : "Export CSV"}
          </Button>
        </div>
      </div>

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-destructive">
            {error}
          </CardContent>
        </Card>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Amount"
              value={paiseToRupeesDisplay(data.totals.totalAmount)}
              subtitle={`Cash ${paiseToRupeesDisplay(data.totals.totalCash)} · UPI ${paiseToRupeesDisplay(data.totals.totalUpi)}`}
              icon={FiDollarSign}
              accent="primary"
              index={0}
            />
            <StatCard
              label="Net Amount"
              value={paiseToRupeesDisplay(data.totals.netAmount)}
              subtitle={`Cash ${paiseToRupeesDisplay(data.totals.netCash)} · UPI ${paiseToRupeesDisplay(data.totals.netUpi)}`}
              icon={FiTrendingUp}
              accent="success"
              index={1}
            />
            <StatCard
              label="Total Expense"
              value={paiseToRupeesDisplay(data.totals.totalExpense)}
              subtitle={`Cash ${paiseToRupeesDisplay(data.totals.cashExpense)} · UPI ${paiseToRupeesDisplay(data.totals.upiExpense)}`}
              icon={FiTrendingDown}
              accent="danger"
              index={2}
            />
            <StatCard
              label="Transaction Charges"
              value={paiseToRupeesDisplay(data.totals.totalTransactionCharge)}
              subtitle={`Cash ${paiseToRupeesDisplay(data.totals.totalTransactionChargeCash)} · UPI ${paiseToRupeesDisplay(data.totals.totalTransactionChargeUpi)}`}
              icon={FiRepeat}
              accent="secondary"
              index={3}
            />
          </div>

          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
              <CardTitle className="text-base">
                Daily Snapshots ({data.totalCount})
              </CardTitle>
              <span className="text-xs text-muted-foreground">
                Showing {data.dateFrom} to {data.dateTo}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              {data.items.length === 0 ? (
                <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                  No daily snapshots found for the selected date range.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>View</TableHead>
                        <TableHead>Report ID / Email</TableHead>
                        <TableHead className="text-right">Total Amount</TableHead>
                        <TableHead className="text-right">Net Amount</TableHead>
                        <TableHead className="text-right">Total Expense</TableHead>
                        <TableHead className="text-right">Cash Expense</TableHead>
                        <TableHead className="text-right">UPI Expense</TableHead>
                        <TableHead className="text-right">Cash→UPI Amt</TableHead>
                        <TableHead className="text-right">PayBingo Amt</TableHead>
                        <TableHead className="text-right">Total Charge</TableHead>
                        <TableHead className="text-right">Cash Charge</TableHead>
                        <TableHead className="text-right">UPI Charge</TableHead>
                        <TableHead>Captured</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.items.map((row) => (
                        <TableRow key={row._id}>
                          <TableCell className="whitespace-nowrap font-medium">
                            {formatDateKey(row.dateKey)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelected(row)}
                              aria-label={`View report for ${formatDateKey(row.dateKey)}`}
                              title="View details"
                            >
                              <FiEye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {row.reports.length === 0 ? (
                              <span className="text-xs text-muted-foreground">No report</span>
                            ) : (
                              <div className="space-y-1.5">
                                {row.reports.map((report) => (
                                  <div key={report.reportId} className="flex items-center gap-2">
                                    <span className="font-mono text-xs">{report.reportId}</span>
                                    <EmailStatusBadge status={report.emailStatus} />
                                  </div>
                                ))}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <div>{paiseToRupeesDisplay(row.totalAmount)}</div>
                            <div className="text-[11px] text-muted-foreground">
                              C: {paiseToRupeesDisplay(row.totalCash)} · U:{" "}
                              {paiseToRupeesDisplay(row.totalUpi)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            <div>{paiseToRupeesDisplay(row.netAmount)}</div>
                            <div className="text-[11px] text-muted-foreground">
                              C: {paiseToRupeesDisplay(row.netCash)} · U:{" "}
                              {paiseToRupeesDisplay(row.netUpi)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.totalExpense)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.cashExpense)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.upiExpense)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.totalCashToUpiAmount)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.totalPaybingoAmount)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums font-medium">
                            {paiseToRupeesDisplay(row.totalTransactionCharge)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.totalTransactionChargeCash)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {paiseToRupeesDisplay(row.totalTransactionChargeUpi)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                            <div>{formatTimeIST(row.snapshotAt)}</div>
                            <Badge variant="outline" className="mt-1 text-[10px]">
                              {row.source}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {data.totalPages > 1 && (
                <div className="flex flex-col gap-3 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-muted-foreground">
                    Page {data.page} of {data.totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || loading}
                      onClick={() => handlePageChange(page - 1)}
                    >
                      <FiChevronLeft className="mr-1 h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= data.totalPages || loading}
                      onClick={() => handlePageChange(page + 1)}
                    >
                      Next
                      <FiChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      <ReportDetailsModal item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}