"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyTransactionVolumeChart,
  MonthlyTransactionTrendChart,
  TransactionTypePieChart,
  ChargeMethodPieChart,
  type DailyVolumePoint,
  type MonthlyTransactionTrendPoint,
  type TypeDistributionPoint,
  type ChargeMethodSplitPoint,
} from "@/components/charts/transaction-charts";
import { TransactionListSection } from "@/components/transactions/transaction-list-section";
import { CollectionStats } from "@/components/shared/section-views";

interface SummaryResponse {
  charts: {
    dailyVolume: DailyVolumePoint[];
    monthlyTrends: MonthlyTransactionTrendPoint[];
    typeDistribution: TypeDistributionPoint[];
    chargeMethodSplit: ChargeMethodSplitPoint[];
  };
}

export default function OwnerTransactionsPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSummary = useCallback(() => {
    fetch("/api/transactions/summary")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load transaction summary.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to load transaction summary."
        );
      });
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, refreshKey]);

  function handleChanged() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Transaction Management</h1>
        <p className="text-sm text-muted-foreground">
          Manage Cash to UPI transfers and PayBingo withdrawals across your shop.
        </p>
      </div>

      <CollectionStats type="transactions" role="owner" refreshKey={refreshKey} />

      {!data ? (
        <Skeleton loaderKey="ownerTransactions" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Daily Transaction Volume (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <DailyTransactionVolumeChart data={data.charts.dailyVolume} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Monthly Service Charge Trends (Last 6 Months)</CardTitle>
            </CardHeader>
            <CardContent>
              <MonthlyTransactionTrendChart data={data.charts.monthlyTrends} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Cash to UPI vs PayBingo (This Month)</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionTypePieChart data={data.charts.typeDistribution} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Cash vs UPI Charge Collection (This Month)</CardTitle>
            </CardHeader>
            <CardContent>
              <ChargeMethodPieChart data={data.charts.chargeMethodSplit} />
            </CardContent>
          </Card>
        </div>
      )}

      <TransactionListSection
        mode="owner"
        title="Today's Transactions"
        subtitle="Click any row to edit."
        todayOnly
        viewAllHref="/owner/transactions/all"
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}