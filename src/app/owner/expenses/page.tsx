"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { FiCalendar } from "react-icons/fi";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import { ExpenseListSection } from "@/components/expenses/expense-list-section";
import { AddExpenseModal } from "@/components/forms/add-expense-modal";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface PeriodMetrics {
  revenue: number;
  cashRevenue: number;
  upiRevenue: number;
  expenses: number;
  cashExpenses: number;
  upiExpenses: number;
  expenseCount: number;
  netCash: number;
  netUpi: number;
  netCollection: number;
}

interface SummaryResponse {
  today: PeriodMetrics;
  month: PeriodMetrics;
  custom: PeriodMetrics | null;
  charts: {
    dailyRevenueVsExpense: DailyComparisonPoint[];
    monthlyExpenseTrends: MonthlyTrendPoint[];
    paymentDistribution: PaymentSplitPoint[];
    categoryBreakdown: CategoryBreakdownPoint[];
  };
}

type DatePreset = "today" | "yesterday" | "7d" | "month" | "custom";

function formatLocalISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function OwnerExpensesPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [preset, setPreset] = useState<DatePreset>("today");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSummary = useCallback((from?: string, to?: string) => {
    const sp = new URLSearchParams();
    if (from && to) {
      sp.set("dateFrom", from);
      sp.set("dateTo", to);
    }
    const qs = sp.toString() ? `?${sp.toString()}` : "";
    fetch(`/api/expenses/summary${qs}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load expense summary.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to load expense summary."
        );
      });
  }, []);

  useEffect(() => {
    loadSummary(
      dateFrom && dateTo ? dateFrom : undefined,
      dateFrom && dateTo ? dateTo : undefined
    );
  }, [loadSummary, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  function handlePresetChange(next: DatePreset) {
    setPreset(next);
    const now = new Date();
    if (next === "today" || next === "month") {
      setDateFrom("");
      setDateTo("");
      loadSummary();
    } else if (next === "yesterday") {
      const y = new Date(now);
      y.setDate(now.getDate() - 1);
      const iso = formatLocalISO(y);
      setDateFrom(iso);
      setDateTo(iso);
      loadSummary(iso, iso);
    } else if (next === "7d") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      const fromIso = formatLocalISO(start);
      const toIso = formatLocalISO(now);
      setDateFrom(fromIso);
      setDateTo(toIso);
      loadSummary(fromIso, toIso);
    }
  }

  function applyCustomRange() {
    if (!dateFrom || !dateTo) {
      toast.error("Select both start and end dates.");
      return;
    }
    loadSummary(dateFrom, dateTo);
  }

  const paymentSplitPct = useMemo(() => {
    if (!data) return { cashPct: 0, upiPct: 0 };
    const total = data.month.cashExpenses + data.month.upiExpenses;
    if (total <= 0) return { cashPct: 0, upiPct: 0 };
    const cashPct = Math.round((data.month.cashExpenses / total) * 100);
    return { cashPct, upiPct: 100 - cashPct };
  }, [data]);

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="space-y-1">
          <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
            Shop Expenses &amp; Net Impact
          </h1>
          <p className="text-sm text-muted-foreground">
            Track daily shop outflows and see how Cash and UPI expenses adjust
            calculated balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value as DatePreset)}
            aria-label="Filter expense period"
            className="h-10 rounded-md border border-border bg-card px-3 text-xs font-semibold text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="7d">Last 7 Days</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Date Range</option>
          </select>

          <AddExpenseModal
            triggerLabel="Add Expense"
            onCreated={() => setRefreshKey((k) => k + 1)}
          />
        </div>
      </section>

      {/* Custom Date Range Picker Bar */}
      {preset === "custom" && (
        <div className="glass-card flex flex-wrap items-center gap-2.5 p-3">
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-auto"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-auto"
          />
          <Button variant="secondary" size="sm" onClick={applyCustomRange}>
            <FiCalendar className="h-4 w-4" />
            Apply Range
          </Button>
          {data?.custom && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handlePresetChange("today")}
            >
              Clear
            </Button>
          )}
        </div>
      )}

      {!data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-md" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-lg" />
            <Skeleton className="h-72 rounded-lg" />
          </div>
        </div>
      ) : (
        <>
          {/* Custom / Selected Range Banner */}
          {data.custom && (
            <section className="glass-card space-y-3 border-primary/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-title text-sm font-semibold text-foreground">
                  Selected Range Summary ({dateFrom} to {dateTo})
                </h2>
                <span className="font-mono text-xs text-muted-foreground">
                  {data.custom.expenseCount} expense items
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 tabular-nums">
                <div className="rounded-md border border-border bg-background/50 p-3">
                  <p className="text-xs text-muted-foreground">Range Revenue</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-primary">
                    {paiseToRupeesDisplay(data.custom.revenue)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-background/50 p-3">
                  <p className="text-xs text-muted-foreground">Range Expenses</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-danger">
                    {paiseToRupeesDisplay(data.custom.expenses)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-background/50 p-3">
                  <p className="text-xs text-muted-foreground">Cash Expenses</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-warning">
                    {paiseToRupeesDisplay(data.custom.cashExpenses)}
                  </p>
                </div>
                <div className="rounded-md border border-border bg-background/50 p-3">
                  <p className="text-xs text-muted-foreground">UPI Expenses</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-warning">
                    {paiseToRupeesDisplay(data.custom.upiExpenses)}
                  </p>
                </div>
                <div className="col-span-2 rounded-md border border-border bg-background/50 p-3 sm:col-span-1">
                  <p className="text-xs text-muted-foreground">Net Collection</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-success">
                    {paiseToRupeesDisplay(data.custom.netCollection)}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* 7 Summary Cards */}
          <section className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 tabular-nums">
            <article className="glass-card flex flex-col gap-1 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Today&apos;s Total
              </span>
              <span className="font-title text-lg font-semibold text-danger">
                {paiseToRupeesDisplay(data.today.expenses)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Cash Expenses
              </span>
              <span className="font-title text-lg font-semibold text-warning">
                {paiseToRupeesDisplay(data.today.cashExpenses)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                UPI Expenses
              </span>
              <span className="font-title text-lg font-semibold text-warning">
                {paiseToRupeesDisplay(data.today.upiExpenses)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                This Month
              </span>
              <span className="font-title text-lg font-semibold text-danger">
                {paiseToRupeesDisplay(data.month.expenses)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1 border-primary/40 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Net Cash Today
              </span>
              <span className="font-title text-lg font-semibold text-foreground">
                {paiseToRupeesDisplay(data.today.netCash)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1 border-primary/40 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Net UPI Today
              </span>
              <span className="font-title text-lg font-semibold text-foreground">
                {paiseToRupeesDisplay(data.today.netUpi)}
              </span>
            </article>

            <article className="glass-card col-span-2 flex flex-col gap-1 border-primary/50 p-3.5 md:col-span-1">
              <span className="text-xs font-medium text-muted-foreground">
                Net Collection
              </span>
              <span className="font-title text-lg font-semibold text-success">
                {paiseToRupeesDisplay(data.today.netCollection)}
              </span>
            </article>
          </section>

          {/* Charts Grid */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <article className="glass-card flex flex-col gap-4 p-5">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-title text-base font-semibold text-foreground">
                  Daily Revenue vs Expense (Last 7 Days)
                </h2>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="text-success">● Revenue</span>
                  <span className="text-danger">● Expense</span>
                </div>
              </header>
              <DailyRevenueExpenseChart
                data={data.charts.dailyRevenueVsExpense}
              />
            </article>

            <article className="glass-card flex flex-col gap-4 p-5">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-title text-base font-semibold text-foreground">
                  Expense Category Breakdown (This Month)
                </h2>
                <span className="font-mono text-xs text-muted-foreground">
                  Cash {paymentSplitPct.cashPct}% · UPI {paymentSplitPct.upiPct}
                  %
                </span>
              </header>
              <ExpenseCategoryBarChart data={data.charts.categoryBreakdown} />
            </article>

            <article className="glass-card flex flex-col gap-4 p-5">
              <header>
                <h2 className="font-title text-base font-semibold text-foreground">
                  Monthly Expense Trends (Last 6 Months)
                </h2>
              </header>
              <MonthlyExpenseTrendChart
                data={data.charts.monthlyExpenseTrends}
              />
            </article>

            <article className="glass-card flex flex-col gap-4 p-5">
              <header>
                <h2 className="font-title text-base font-semibold text-foreground">
                  Cash vs UPI Expenses (This Month)
                </h2>
              </header>
              <ExpensePaymentPieChart data={data.charts.paymentDistribution} />
            </article>
          </section>
        </>
      )}

      {/* Searchable Expense History */}
      <ExpenseListSection
        mode="owner"
        title="Expense History"
        subtitle="Filter by date, creator, role, category, or payment method, or click any row to view/edit."
        refreshTrigger={refreshKey}
        onDataChanged={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}