"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyEntryCollectionChart,
  EntryPaymentPieChart,
  type DailyEntryCollectionPoint,
  type EntryPaymentSplitPoint,
} from "@/components/charts/entry-charts";
import { EntryListSection } from "@/components/entries/entry-list-section";
import { CollectionStats } from "@/components/shared/section-views";

interface SummaryResponse {
  charts: {
    dailyCollection: DailyEntryCollectionPoint[];
    paymentMethodSplit: EntryPaymentSplitPoint[];
  };
}

export default function PartnerEntriesPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    fetch("/api/entries/summary")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load entries.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load entries.");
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
        <h1 className="text-xl font-semibold">My Entries</h1>
        <p className="text-sm text-muted-foreground">
          Today&apos;s entries, with your collections and share.
        </p>
      </div>

      <CollectionStats type="entries" role="partner" refreshKey={refreshKey} />

      {!data ? (
        <Skeleton loaderKey="partnerEntries" />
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
              <CardTitle>Cash vs UPI Collection (This Month)</CardTitle>
            </CardHeader>
            <CardContent>
              <EntryPaymentPieChart data={data.charts.paymentMethodSplit} />
            </CardContent>
          </Card>
        </div>
      )}

      <EntryListSection
        mode="partner"
        title="Today's Entries"
        subtitle="Only entries created by you are visible here."
        todayOnly
        viewAllHref="/partner/entries/all"
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}