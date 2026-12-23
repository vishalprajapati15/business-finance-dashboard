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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  custom: EntryTotalsBlock | null;
  charts: {
    dailyCollection: DailyEntryCollectionPoint[];
    monthlyTrends: MonthlyEntryTrendPoint[];
    paymentMethodSplit: EntryPaymentSplitPoint[];
    serviceBreakdown: EntryServiceBreakdownPoint[];
  };
}

export default function OwnerEntriesPage() {
  const [data, setData] = useState<SummaryResponse | null>(null);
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
    fetch(`/api/entries/summary${qs}`)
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
    loadSummary(
      dateFrom && dateTo ? dateFrom : undefined,
      dateFrom && dateTo ? dateTo : undefined
    );
  }, [loadSummary, refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  function applyCustomRange() {
    if (!dateFrom || !dateTo) {
      toast.error("Select both start and end dates.");
      return;
    }
    loadSummary(dateFrom, dateTo);
  }

  function resetCustomRange() {
    setDateFrom("");
    setDateTo("");
    loadSummary();
  }

  function handleChanged() {
    setRefreshKey((k) => k + 1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Entry Collection</h1>
          <p className="text-sm text-muted-foreground">
            Track, filter, and edit all service collection entries across your shop.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="Summary from date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-auto"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="date"
            aria-label="Summary to date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-auto"
          />
          <Button variant="outline" size="sm" onClick={applyCustomRange}>
            <FiCalendar className="h-4 w-4" />
            Apply Range
          </Button>
          {data?.custom && (
            <Button variant="ghost" size="sm" onClick={resetCustomRange}>
              Clear
            </Button>
          )}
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
          {data.custom && (
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle className="text-base">
                  Custom Range Summary ({dateFrom} to {dateTo})
                </CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-4">
                <StatCard
                  label="Range Entries"
                  value={String(data.custom.totalEntries)}
                  icon={FiActivity}
                  accent="primary"
                />
                <StatCard
                  label="Range Collection"
                  value={paiseToRupeesDisplay(data.custom.totalAmount)}
                  icon={FiDollarSign}
                  accent="success"
                />
                <StatCard
                  label="Cash / UPI"
                  value={`${paiseToRupeesDisplay(data.custom.cashAmount)} / ${paiseToRupeesDisplay(data.custom.upiAmount)}`}
                  icon={FiCreditCard}
                  accent="secondary"
                />
                <StatCard
                  label="Owner / Partner Share"
                  value={`${paiseToRupeesDisplay(data.custom.ownerShare)} / ${paiseToRupeesDisplay(data.custom.partnerShare)}`}
                  icon={FiPieChart}
                  accent="warning"
                />
              </CardContent>
            </Card>
          )}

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
              label="Owner Share"
              value={paiseToRupeesDisplay(data.allTime.ownerShare)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.ownerShare)}`}
              icon={FiTrendingUp}
              accent="secondary"
            />
            <StatCard
              index={5}
              label="Partner Share"
              value={paiseToRupeesDisplay(data.allTime.partnerShare)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.partnerShare)}`}
              icon={FiUsers}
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
              subtitle={`Owner: ${paiseToRupeesDisplay(data.today.ownerShare)}`}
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
                <CardTitle>Monthly Collection Trends (Last 6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <MonthlyEntryTrendChart data={data.charts.monthlyTrends} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>
                  Cash vs UPI Collection ({data.custom ? "Custom Range" : "This Month"})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EntryPaymentPieChart data={data.charts.paymentMethodSplit} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>
                  Top Services ({data.custom ? "Custom Range" : "This Month"})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <EntryServiceBarChart data={data.charts.serviceBreakdown} />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <EntryListSection
        mode="owner"
        title="All Shop Entries"
        subtitle="Filter by service, payment method, user, date range, or click any row to edit."
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}
