"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyTransactionVolumeChart,
  ChargeMethodPieChart,
  type DailyVolumePoint,
  type ChargeMethodSplitPoint,
} from "@/components/charts/transaction-charts";
import { TransactionListSection } from "@/components/transactions/transaction-list-section";
import { CollectionStats } from "@/components/shared/section-views";

interface SummaryResponse {
  charts: {
    dailyVolume: DailyVolumePoint[];
    chargeMethodSplit: ChargeMethodSplitPoint[];
  };
}

export default function PartnerTransactionsPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    fetch("/api/transactions/summary")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load transactions.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to load transactions."
        );
      });
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  function handleChanged() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">My Transactions</h1>
        <p className="text-sm text-muted-foreground">
          Today&apos;s transactions, with your service charges.
        </p>
      </div>

      <CollectionStats type="transactions" role="partner" refreshKey={refreshKey} />

      {!data ? (
        <Skeleton loaderKey="partnerTransactions" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Daily Volume (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <DailyTransactionVolumeChart data={data.charts.dailyVolume} />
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
        mode="partner"
        title="Today's Transactions"
        subtitle="Only transactions created by you are visible here."
        todayOnly
        viewAllHref="/partner/transactions/all"
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}