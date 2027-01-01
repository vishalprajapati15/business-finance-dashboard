"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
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
import { CollectionStats } from "@/components/shared/section-views";

interface SummaryResponse {
  month: {
    cashExpenses: number;
    upiExpenses: number;
  };
  charts: {
    dailyRevenueVsExpense: DailyComparisonPoint[];
    monthlyExpenseTrends: MonthlyTrendPoint[];
    paymentDistribution: PaymentSplitPoint[];
    categoryBreakdown: CategoryBreakdownPoint[];
  };
}

export default function OwnerExpensesPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSummary = useCallback(() => {
    fetch("/api/expenses/summary")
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
    loadSummary();
  }, [loadSummary, refreshKey]);

  const monthTotal = data ? data.month.cashExpenses + data.month.upiExpenses : 0;
  const cashPct =
    data && monthTotal > 0 ? Math.round((data.month.cashExpenses / monthTotal) * 100) : 0;
  const upiPct = monthTotal > 0 ? 100 - cashPct : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
          Shop Expenses &amp; Net Impact
        </h1>
        <p className="text-sm text-muted-foreground">
          Track daily shop outflows and see how Cash and UPI expenses adjust
          calculated balances.
        </p>
      </div>

      <CollectionStats type="expenses" role="owner" refreshKey={refreshKey} />

      {!data ? (
        <Skeleton loaderKey="ownerExpenses" />
      ) : (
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
            <DailyRevenueExpenseChart data={data.charts.dailyRevenueVsExpense} />
          </article>

          <article className="glass-card flex flex-col gap-4 p-5">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-base font-semibold text-foreground">
                Expense Category Breakdown (This Month)
              </h2>
              <span className="font-mono text-xs text-muted-foreground">
                Cash {cashPct}% · UPI {upiPct}%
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
            <MonthlyExpenseTrendChart data={data.charts.monthlyExpenseTrends} />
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
      )}

      <ExpenseListSection
        mode="owner"
        title="Today's Expenses"
        subtitle="Click any row to view or edit."
        todayOnly
        viewAllHref="/owner/expenses/all"
        refreshTrigger={refreshKey}
        onDataChanged={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}