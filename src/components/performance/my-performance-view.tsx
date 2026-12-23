"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiList,
  FiDollarSign,
  FiUser,
  FiUserCheck,
  FiRepeat,
  FiTrendingDown,
  FiCalendar,
} from "react-icons/fi";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyEntryCollectionChart,
  EntryPaymentPieChart,
  type DailyEntryCollectionPoint,
  type EntryPaymentSplitPoint,
} from "@/components/charts/entry-charts";
import {
  DailyTransactionVolumeChart,
  ChargeMethodPieChart,
  type DailyVolumePoint,
  type ChargeMethodSplitPoint,
} from "@/components/charts/transaction-charts";
import {
  DailyRevenueExpenseChart,
  MonthlyExpenseTrendChart,
  ExpensePaymentPieChart,
  ExpenseCategoryBarChart,
  type DailyComparisonPoint,
  type MonthlyTrendPoint,
  type PaymentSplitPoint,
  type CategoryBreakdownPoint,
} from "@/components/charts/expense-charts";
import { cn, paiseToRupeesDisplay } from "@/lib/utils";
import type { IconType } from "react-icons";

interface PerformanceResponse {
  role: "partner" | "worker";
  dateRange: {
    from: string;
    to: string;
    minDate: string;
    maxDate: string;
  };
  entries: {
    summary: {
      totalEntries: number;
      totalCollection: number;
      cashCollection: number;
      upiCollection: number;
      ownerShare: number;
      ownerShareCash: number;
      ownerShareUpi: number;
      myShare: number;
      myShareCash: number;
      myShareUpi: number;
    };
    charts: {
      dailyCollection: DailyEntryCollectionPoint[];
      paymentMethodSplit: EntryPaymentSplitPoint[];
    };
  };
  transactions: {
    summary: {
      totalTransactions: number;
      totalAmount: number;
      cashToUpiAmount: number;
      paybingoAmount: number;
      totalCharge: number;
      cashCharge: number;
      upiCharge: number;
      ownerShare: number;
      ownerShareCash: number;
      ownerShareUpi: number;
      myShare: number;
      myShareCash: number;
      myShareUpi: number;
    };
    charts: {
      dailyVolume: DailyVolumePoint[];
      chargeMethodSplit: ChargeMethodSplitPoint[];
    };
  };
  expenses: {
    summary: {
      totalExpenses: number;
      totalAmount: number;
      cashAmount: number;
      upiAmount: number;
      ownerShare: number;
      ownerShareCash: number;
      ownerShareUpi: number;
      myShare: number;
      myShareCash: number;
      myShareUpi: number;
    };
    charts: {
      dailyRevenueVsExpense: DailyComparisonPoint[];
      monthlyExpenseTrends: MonthlyTrendPoint[];
      paymentDistribution: PaymentSplitPoint[];
      categoryBreakdown: CategoryBreakdownPoint[];
    };
  };
}

/** Format "YYYY-MM-DD" to "dd/mm/yyyy" for display. */
function toDDMMYYYY(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

const ACCENT_MAP = {
  primary: "text-primary bg-primary/10",
  secondary: "text-secondary bg-secondary/10",
  success: "text-success bg-success/10",
  warning: "text-warning bg-warning/10",
  danger: "text-danger bg-danger/10",
};

function PerformanceMetricBox({
  label,
  value,
  cash,
  upi,
  showSplit = false,
  note,
  icon: Icon,
  accent = "primary",
}: {
  label: string;
  value: string;
  cash?: number;
  upi?: number;
  showSplit?: boolean;
  note?: string;
  icon: IconType;
  accent?: keyof typeof ACCENT_MAP;
}) {
  return (
    <div className="glass-card p-5 transition-shadow duration-300 hover:shadow-glow">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-semibold text-foreground">
            {value}
          </p>
          {showSplit && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
              <span>
                Cash:{" "}
                <strong className="font-medium text-foreground">
                  {paiseToRupeesDisplay(cash ?? 0)}
                </strong>
              </span>
              <span>
                UPI:{" "}
                <strong className="font-medium text-foreground">
                  {paiseToRupeesDisplay(upi ?? 0)}
                </strong>
              </span>
            </div>
          )}
          {note && (
            <p className="mt-1.5 text-[11px] text-muted-foreground">{note}</p>
          )}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-md",
            ACCENT_MAP[accent]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export function MyPerformanceView({ role }: { role: "partner" | "worker" }) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [minDate, setMinDate] = useState("");
  const [maxDate, setMaxDate] = useState("");
  const [data, setData] = useState<PerformanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isWorker = role === "worker";

  const fetchPerformance = useCallback((from?: string, to?: string) => {
    setLoading(true);
    setError(null);
    const sp = new URLSearchParams();
    if (from && to) {
      sp.set("dateFrom", from);
      sp.set("dateTo", to);
    }
    fetch(`/api/dashboard/performance?${sp.toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load performance.");
        return j as PerformanceResponse;
      })
      .then((res) => {
        setData(res);
        setDateFrom(res.dateRange.from);
        setDateTo(res.dateRange.to);
        setMinDate(res.dateRange.minDate);
        setMaxDate(res.dateRange.maxDate);
      })
      .catch((err) => {
        const msg =
          err instanceof Error ? err.message : "Failed to load performance.";
        setError(msg);
        toast.error(msg);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  function handleApply() {
    if (!dateFrom || !dateTo) {
      toast.error("Please select both start date and end date.");
      return;
    }
    if (dateFrom > dateTo) {
      toast.error("Start date cannot be after end date.");
      return;
    }
    if (maxDate && dateTo > maxDate) {
      toast.error("End date cannot be in the future.");
      return;
    }
    if (minDate && dateFrom < minDate) {
      toast.error("Date range cannot go back more than 2 months.");
      return;
    }
    fetchPerformance(dateFrom, dateTo);
  }

  return (
    <div className="space-y-8">
      {/* Header & Date Filter */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">My Performance</h1>
          <p className="text-sm text-muted-foreground">
            Default range: previous 1 month up to today (maximum 2 months back, no future dates).
          </p>
          {data && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-primary">
              <FiCalendar className="h-3.5 w-3.5" />
              Showing: {toDDMMYYYY(data.dateRange.from)} to{" "}
              {toDDMMYYYY(data.dateRange.to)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <Input
              type="date"
              aria-label="Start date (dd/mm/yyyy)"
              value={dateFrom}
              min={minDate || undefined}
              max={dateTo || maxDate || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-auto"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              aria-label="End date (dd/mm/yyyy)"
              value={dateTo}
              min={dateFrom || minDate || undefined}
              max={maxDate || undefined}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-auto"
            />
          </div>
          <Button variant="outline" onClick={handleApply} disabled={loading}>
            Apply
          </Button>
        </div>
      </div>

      {error ? (
        <p className="py-12 text-center text-sm text-danger">{error}</p>
      ) : !data && loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: isWorker ? 2 : 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        </div>
      ) : data ? (
        <>
          {/* SECTION 1: My Entries */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">My Entries</h2>
              <span className="text-xs text-muted-foreground">
                {toDDMMYYYY(data.dateRange.from)} – {toDDMMYYYY(data.dateRange.to)}
              </span>
            </div>

            <div
              className={cn(
                "grid grid-cols-1 gap-4 sm:grid-cols-2",
                !isWorker && "lg:grid-cols-4"
              )}
            >
              <PerformanceMetricBox
                label="Total Entries"
                value={String(data.entries.summary.totalEntries)}
                note="In selected range"
                icon={FiList}
                accent="secondary"
              />
              <PerformanceMetricBox
                label="Total Collection"
                value={paiseToRupeesDisplay(data.entries.summary.totalCollection)}
                cash={data.entries.summary.cashCollection}
                upi={data.entries.summary.upiCollection}
                showSplit
                icon={FiDollarSign}
                accent="primary"
              />
              {!isWorker && (
                <>
                  <PerformanceMetricBox
                    label="Total Owner Share"
                    value={paiseToRupeesDisplay(data.entries.summary.ownerShare)}
                    cash={data.entries.summary.ownerShareCash}
                    upi={data.entries.summary.ownerShareUpi}
                    showSplit
                    icon={FiUserCheck}
                    accent="warning"
                  />
                  <PerformanceMetricBox
                    label="Total My Share"
                    value={paiseToRupeesDisplay(data.entries.summary.myShare)}
                    cash={data.entries.summary.myShareCash}
                    upi={data.entries.summary.myShareUpi}
                    showSplit
                    icon={FiUser}
                    accent="success"
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Daily Collection (Last 7 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <DailyEntryCollectionChart
                    data={data.entries.charts.dailyCollection}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Cash vs UPI Collection</CardTitle>
                </CardHeader>
                <CardContent>
                  <EntryPaymentPieChart
                    data={data.entries.charts.paymentMethodSplit}
                  />
                </CardContent>
              </Card>
            </div>
          </section>

          {/* SECTION 2: My Transactions */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">My Transactions</h2>
              <span className="text-xs text-muted-foreground">
                All transaction charges go to Owner&apos;s share (Cash → Cash, UPI → UPI)
              </span>
            </div>

            <div
              className={cn(
                "grid grid-cols-1 gap-4 sm:grid-cols-2",
                !isWorker && "lg:grid-cols-4"
              )}
            >
              <PerformanceMetricBox
                label="Total Transactions"
                value={String(data.transactions.summary.totalTransactions)}
                note={`Txn Amount: ${paiseToRupeesDisplay(data.transactions.summary.totalAmount)}`}
                icon={FiRepeat}
                accent="secondary"
              />
              <PerformanceMetricBox
                label="Total Collection"
                value={paiseToRupeesDisplay(data.transactions.summary.totalCharge)}
                cash={data.transactions.summary.cashCharge}
                upi={data.transactions.summary.upiCharge}
                showSplit
                note="Service charges collected"
                icon={FiDollarSign}
                accent="primary"
              />
              {!isWorker && (
                <>
                  <PerformanceMetricBox
                    label="Total Owner Share"
                    value={paiseToRupeesDisplay(data.transactions.summary.ownerShare)}
                    cash={data.transactions.summary.ownerShareCash}
                    upi={data.transactions.summary.ownerShareUpi}
                    showSplit
                    note="100% of transaction charges"
                    icon={FiUserCheck}
                    accent="warning"
                  />
                  <PerformanceMetricBox
                    label="Total My Share"
                    value={paiseToRupeesDisplay(data.transactions.summary.myShare)}
                    cash={data.transactions.summary.myShareCash}
                    upi={data.transactions.summary.myShareUpi}
                    showSplit
                    icon={FiUser}
                    accent="success"
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Daily Volume (Last 7 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <DailyTransactionVolumeChart
                    data={data.transactions.charts.dailyVolume}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Cash vs UPI Charge Collection</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChargeMethodPieChart
                    data={data.transactions.charts.chargeMethodSplit}
                  />
                </CardContent>
              </Card>
            </div>
          </section>

          {/* SECTION 3: My Expenses */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">My Expenses</h2>
              <span className="text-xs text-muted-foreground">
                {toDDMMYYYY(data.dateRange.from)} – {toDDMMYYYY(data.dateRange.to)}
              </span>
            </div>

            <div
              className={cn(
                "grid grid-cols-1 gap-4 sm:grid-cols-2",
                !isWorker && "lg:grid-cols-4"
              )}
            >
              <PerformanceMetricBox
                label="Total Expenses"
                value={String(data.expenses.summary.totalExpenses)}
                note="Recorded in selected range"
                icon={FiTrendingDown}
                accent="danger"
              />
              <PerformanceMetricBox
                label="Total Amount"
                value={paiseToRupeesDisplay(data.expenses.summary.totalAmount)}
                cash={data.expenses.summary.cashAmount}
                upi={data.expenses.summary.upiAmount}
                showSplit
                icon={FiDollarSign}
                accent="warning"
              />
              {!isWorker && (
                <>
                  <PerformanceMetricBox
                    label="Total Owner Share"
                    value={paiseToRupeesDisplay(data.expenses.summary.ownerShare)}
                    cash={data.expenses.summary.ownerShareCash}
                    upi={data.expenses.summary.ownerShareUpi}
                    showSplit
                    note="Deducted from owner share"
                    icon={FiUserCheck}
                    accent="danger"
                  />
                  <PerformanceMetricBox
                    label="Total My Share"
                    value={paiseToRupeesDisplay(data.expenses.summary.myShare)}
                    cash={data.expenses.summary.myShareCash}
                    upi={data.expenses.summary.myShareUpi}
                    showSplit
                    icon={FiUser}
                    accent="success"
                  />
                </>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Daily Revenue vs Expenses (Last 7 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <DailyRevenueExpenseChart
                    data={data.expenses.charts.dailyRevenueVsExpense}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Expense Trends (Last 6 Months)</CardTitle>
                </CardHeader>
                <CardContent>
                  <MonthlyExpenseTrendChart
                    data={data.expenses.charts.monthlyExpenseTrends}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Cash vs UPI Expenses</CardTitle>
                </CardHeader>
                <CardContent>
                  <ExpensePaymentPieChart
                    data={data.expenses.charts.paymentDistribution}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Expense Category Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <ExpenseCategoryBarChart
                    data={data.expenses.charts.categoryBreakdown}
                  />
                </CardContent>
              </Card>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
