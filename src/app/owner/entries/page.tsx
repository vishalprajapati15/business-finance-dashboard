"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyEntryCollectionChart,
  MonthlyEntryTrendChart,
  EntryPaymentPieChart,
  EntryServiceBarChart,
  type DailyEntryCollectionPoint,
  type MonthlyEntryTrendPoint,
  type EntryPaymentSplitPoint,
  type EntryServiceBreakdownPoint,
} from "@/components/charts/entry-charts";
import { EntryListSection } from "@/components/entries/entry-list-section";
import { CollectionStats } from "@/components/shared/section-views";

interface SummaryResponse {
  charts: {
    dailyCollection: DailyEntryCollectionPoint[];
    monthlyTrends: MonthlyEntryTrendPoint[];
    paymentMethodSplit: EntryPaymentSplitPoint[];
    serviceBreakdown: EntryServiceBreakdownPoint[];
  };
}

export default function OwnerEntriesPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSummary = useCallback(() => {
    fetch("/api/entries/summary")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load entry summary.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load entry summary.");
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
        <h1 className="text-xl font-semibold">Entry Collection</h1>
        <p className="text-sm text-muted-foreground">
          Track, filter, and edit all service collection entries across your shop.
        </p>
      </div>

      <CollectionStats type="entries" role="owner" refreshKey={refreshKey} />

      {!data ? (
        <Skeleton loaderKey="ownerEntries" />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Daily Collection (Last 7 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              <DailyEntryCollectionChart data={data.charts.dailyCollection} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Monthly Collection Trends (Last 6 Months)</CardTitle>
            </CardHeader>
            <CardContent>
              <MonthlyEntryTrendChart data={data.charts.monthlyTrends} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Cash vs UPI Collection (This Month)</CardTitle>
            </CardHeader>
            <CardContent>
              <EntryPaymentPieChart data={data.charts.paymentMethodSplit} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top Services (This Month)</CardTitle>
            </CardHeader>
            <CardContent>
              <EntryServiceBarChart data={data.charts.serviceBreakdown} />
            </CardContent>
          </Card>
        </div>
      )}

      <EntryListSection
        mode="owner"
        title="Today's Entries"
        subtitle="Click any row to edit."
        todayOnly
        viewAllHref="/owner/entries/all"
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}