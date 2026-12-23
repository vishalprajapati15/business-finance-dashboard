"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiActivity,
  FiDollarSign,
  FiCreditCard,
  FiSmartphone,
  FiCalendar,
  FiTrendingUp,
  FiUsers,
  FiPieChart,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyEntryCollectionChart,
  EntryPaymentPieChart,
  type DailyEntryCollectionPoint,
  type EntryPaymentSplitPoint,
} from "@/components/charts/entry-charts";
import { EntryListSection } from "@/components/entries/entry-list-section";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface EntryTotalsBlock {
  totalEntries: number;
  totalAmount: number;
  cashAmount: number;
  upiAmount: number;
  cashCount: number;
  upiCount: number;
  partnerShare: number;
  ownerShare: number;
}

interface SummaryResponse {
  allTime: EntryTotalsBlock;
  today: EntryTotalsBlock;
  month: EntryTotalsBlock;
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">My Entries</h1>
          <p className="text-sm text-muted-foreground">
            View all entries created by you with filters and track your collections and share.
          </p>
        </div>
      </div>

      {!data ? (
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-4">
            <StatCard
              index={0}
              label="Total Entries"
              value={String(data.allTime.totalEntries)}
              subtitle={`This month: ${data.month.totalEntries}`}
              icon={FiActivity}
              accent="primary"
            />
            <StatCard
              index={1}
              label="Total Collection"
              value={paiseToRupeesDisplay(data.allTime.totalAmount)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.totalAmount)}`}
              icon={FiDollarSign}
              accent="success"
            />
            <StatCard
              index={2}
              label="Cash Collected"
              value={paiseToRupeesDisplay(data.allTime.cashAmount)}
              subtitle={`Today: ${paiseToRupeesDisplay(data.today.cashAmount)}`}
              icon={FiCreditCard}
              accent="success"
            />
            <StatCard
              index={3}
              label="UPI Collected"
              value={paiseToRupeesDisplay(data.allTime.upiAmount)}
              subtitle={`Today: ${paiseToRupeesDisplay(data.today.upiAmount)}`}
              icon={FiSmartphone}
              accent="primary"
            />
            <StatCard
              index={4}
              label="My Partner Share"
              value={paiseToRupeesDisplay(data.allTime.partnerShare)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.partnerShare)}`}
              icon={FiUsers}
              accent="secondary"
            />
            <StatCard
              index={5}
              label="Owner Share"
              value={paiseToRupeesDisplay(data.allTime.ownerShare)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.ownerShare)}`}
              icon={FiTrendingUp}
              accent="secondary"
            />
            <StatCard
              index={6}
              label="Today's Entries"
              value={String(data.today.totalEntries)}
              subtitle={`Cash: ${data.today.cashCount} · UPI: ${data.today.upiCount}`}
              icon={FiCalendar}
              accent="warning"
            />
            <StatCard
              index={7}
              label="Today's Collection"
              value={paiseToRupeesDisplay(data.today.totalAmount)}
              subtitle={`Share: ${paiseToRupeesDisplay(data.today.partnerShare)}`}
              icon={FiPieChart}
              accent="success"
            />
          </div>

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
        </>
      )}

      <EntryListSection
        mode="partner"
        title="My Entry History"
        subtitle="Only entries created by you are visible here."
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}
