"use client";

import { useEffect, useState, useCallback } from "react";
import { FiDollarSign, FiList, FiUserCheck, FiUser, FiBriefcase } from "react-icons/fi";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatCard } from "@/components/shared/stat-card";
import { CollectionLineChart } from "@/components/charts/collection-line-chart";
import { RevenueBarChart } from "@/components/charts/revenue-bar-chart";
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
import { paiseToRupeesDisplay } from "@/lib/utils";

interface ReportData {
  totals: {
    totalEntries: number;
    totalRevenue: number;
    ownerCollection: number;
    partnerCollection: number;
    workerGeneratedCollection: number;
  };
  serviceWise: { service: string; total: number; entries: number }[];
  partnerWise: { partner: string; total: number; entries: number }[];
  dailyCollection: { date: string; total: number }[];
  charts: {
    dailyRevenueVsExpense: DailyComparisonPoint[];
    monthlyExpenseTrends: MonthlyTrendPoint[];
    paymentDistribution: PaymentSplitPoint[];
    categoryBreakdown: CategoryBreakdownPoint[];
  };
}

const PERIODS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom" },
];

export default function OwnerReportsPage() {
  const [period, setPeriod] = useState("today");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (period === "custom" && (!dateFrom || !dateTo)) return;
    const sp = new URLSearchParams({ period });
    if (period === "custom") {
      sp.set("dateFrom", dateFrom);
      sp.set("dateTo", dateTo);
    }
    fetch(`/api/reports?${sp.toString()}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load report.");
        return j;
      })
      .then((j) => {
        setError(null);
        setData(j);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Failed to load report.";
        setError(msg);
        toast.error(msg);
      });
  }, [period, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Financial reports</h1>
        <p className="text-sm text-muted-foreground">
          Accurate totals and visualizations computed server-side from real entries and expenses.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={period} onValueChange={setPeriod}>
          <TabsList>
            {PERIODS.map((p) => (
              <TabsTrigger key={p.value} value={p.value}>
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {period === "custom" && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Input type="date" className="w-full sm:w-auto" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <span className="text-xs text-muted-foreground sm:text-sm">to</span>
            <Input type="date" className="w-full sm:w-auto" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            <Button variant="outline" className="w-full sm:w-auto" onClick={load}>
              Apply
            </Button>
          </div>
        )}
      </div>

      {error ? (
        <p className="py-12 text-center text-sm text-danger">{error}</p>
      ) : !data ? (
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
            <StatCard index={0} label="Total entries" value={String(data.totals.totalEntries)} icon={FiList} accent="secondary" />
            <StatCard index={1} label="Total revenue" value={paiseToRupeesDisplay(data.totals.totalRevenue)} icon={FiDollarSign} accent="primary" />
            <StatCard index={2} label="Owner collection" value={paiseToRupeesDisplay(data.totals.ownerCollection)} icon={FiUserCheck} accent="success" />
            <StatCard index={3} label="Partner collection" value={paiseToRupeesDisplay(data.totals.partnerCollection)} icon={FiUser} accent="warning" />
            <StatCard index={4} label="Worker-generated" value={paiseToRupeesDisplay(data.totals.workerGeneratedCollection)} icon={FiBriefcase} accent="primary" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Daily Revenue vs Expenses (Last 7 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <DailyRevenueExpenseChart data={data.charts.dailyRevenueVsExpense} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Monthly Expense Trends (Last 6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <MonthlyExpenseTrendChart data={data.charts.monthlyExpenseTrends} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Cash vs UPI Expenses</CardTitle>
              </CardHeader>
              <CardContent>
                <ExpensePaymentPieChart data={data.charts.paymentDistribution} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Expense Category Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ExpenseCategoryBarChart data={data.charts.categoryBreakdown} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Daily collection (last 7 days)</CardTitle>
              </CardHeader>
              <CardContent>
                <CollectionLineChart data={data.dailyCollection} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Service-wise revenue</CardTitle>
              </CardHeader>
              <CardContent>
                {data.serviceWise.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No entries in this period.</p>
                ) : (
                  <RevenueBarChart
                    data={data.serviceWise.map((s) => ({ label: s.service, total: s.total }))}
                    color="#06B6D4"
                  />
                )}
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Partner-wise performance</CardTitle>
              </CardHeader>
              <CardContent>
                {data.partnerWise.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No partner entries in this period.</p>
                ) : (
                  <RevenueBarChart
                    data={data.partnerWise.map((p) => ({ label: p.partner, total: p.total }))}
                    color="#6366F1"
                  />
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Service-wise collection</CardTitle>
              </CardHeader>
              <CardContent>
                {data.serviceWise.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No entries in this period.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Service</TableHead>
                        <TableHead>Entries</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.serviceWise.map((s) => (
                        <TableRow key={s.service}>
                          <TableCell>{s.service}</TableCell>
                          <TableCell>{s.entries}</TableCell>
                          <TableCell className="text-right">{paiseToRupeesDisplay(s.total)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Partner-wise collection</CardTitle>
              </CardHeader>
              <CardContent>
                {data.partnerWise.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">No partner entries in this period.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Partner</TableHead>
                        <TableHead>Entries</TableHead>
                        <TableHead className="text-right">Share</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.partnerWise.map((p) => (
                        <TableRow key={p.partner}>
                          <TableCell>{p.partner}</TableCell>
                          <TableCell>{p.entries}</TableCell>
                          <TableCell className="text-right">{paiseToRupeesDisplay(p.total)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
