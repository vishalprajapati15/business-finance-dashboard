"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiRepeat,
  FiArrowDownCircle,
  FiDollarSign,
  FiPercent,
  FiCreditCard,
  FiSmartphone,
  FiCalendar,
  FiActivity,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { paiseToRupeesDisplay } from "@/lib/utils";
import type { CurrentTransactionUser } from "@/types";

interface TotalsBlock {
  totalTransactions: number;
  cashToUpiCount: number;
  paybingoCount: number;
  totalAmount: number;
  cashToUpiAmount: number;
  paybingoAmount: number;
  totalCharge: number;
  cashCharge: number;
  upiCharge: number;
}

interface SummaryResponse {
  currentUser: CurrentTransactionUser;
  allTime: TotalsBlock;
  today: TotalsBlock;
  month: TotalsBlock;
  custom: TotalsBlock | null;
  charts: {
    dailyVolume: DailyVolumePoint[];
    monthlyTrends: MonthlyTransactionTrendPoint[];
    typeDistribution: TypeDistributionPoint[];
    chargeMethodSplit: ChargeMethodSplitPoint[];
  };
}

export default function OwnerTransactionsPage() {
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
    fetch(`/api/transactions/summary${qs}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load transaction summary.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(
          err instanceof Error
            ? err.message
            : "Failed to load transaction summary."
        );
      });
  }, []);

  useEffect(() => {
    loadSummary(dateFrom && dateTo ? dateFrom : undefined, dateFrom && dateTo ? dateTo : undefined);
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
          <h1 className="text-xl font-semibold">Transaction Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage Cash to UPI transfers and PayBingo withdrawals across your shop.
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
                  label="Range Transactions"
                  value={String(data.custom.totalTransactions)}
                  subtitle={`C2U: ${data.custom.cashToUpiCount} · PB: ${data.custom.paybingoCount}`}
                  icon={FiActivity}
                  accent="primary"
                />
                <StatCard
                  label="Range Amount"
                  value={paiseToRupeesDisplay(data.custom.totalAmount)}
                  icon={FiDollarSign}
                  accent="secondary"
                />
                <StatCard
                  label="Range Charges"
                  value={paiseToRupeesDisplay(data.custom.totalCharge)}
                  icon={FiPercent}
                  accent="success"
                />
                <StatCard
                  label="Cash / UPI Charges"
                  value={`${paiseToRupeesDisplay(data.custom.cashCharge)} / ${paiseToRupeesDisplay(data.custom.upiCharge)}`}
                  icon={FiCreditCard}
                  accent="warning"
                />
              </CardContent>
            </Card>
          )}

          {/* 8 Required Summary Cards */}
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-4">
            <StatCard
              index={0}
              label="Total Transactions"
              value={String(data.allTime.totalTransactions)}
              subtitle={`This month: ${data.month.totalTransactions}`}
              icon={FiActivity}
              accent="primary"
            />
            <StatCard
              index={1}
              label="Cash to UPI Txns"
              value={String(data.allTime.cashToUpiCount)}
              subtitle={`Amount: ${paiseToRupeesDisplay(data.allTime.cashToUpiAmount)}`}
              icon={FiRepeat}
              accent="primary"
            />
            <StatCard
              index={2}
              label="PayBingo Txns"
              value={String(data.allTime.paybingoCount)}
              subtitle={`Amount: ${paiseToRupeesDisplay(data.allTime.paybingoAmount)}`}
              icon={FiArrowDownCircle}
              accent="secondary"
            />
            <StatCard
              index={3}
              label="Total Txn Amount"
              value={paiseToRupeesDisplay(data.allTime.totalAmount)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.totalAmount)}`}
              icon={FiDollarSign}
              accent="secondary"
            />
            <StatCard
              index={4}
              label="Total Charges Earned"
              value={paiseToRupeesDisplay(data.allTime.totalCharge)}
              subtitle={`Month: ${paiseToRupeesDisplay(data.month.totalCharge)}`}
              icon={FiPercent}
              accent="success"
            />
            <StatCard
              index={5}
              label="Cash Charges Collected"
              value={paiseToRupeesDisplay(data.allTime.cashCharge)}
              subtitle={`Today: ${paiseToRupeesDisplay(data.today.cashCharge)}`}
              icon={FiCreditCard}
              accent="success"
            />
            <StatCard
              index={6}
              label="UPI Charges Collected"
              value={paiseToRupeesDisplay(data.allTime.upiCharge)}
              subtitle={`Today: ${paiseToRupeesDisplay(data.today.upiCharge)}`}
              icon={FiSmartphone}
              accent="primary"
            />
            <StatCard
              index={7}
              label="Today's Transactions"
              value={String(data.today.totalTransactions)}
              subtitle={`Charges: ${paiseToRupeesDisplay(data.today.totalCharge)}`}
              icon={FiCalendar}
              accent="warning"
            />
          </div>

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
                <CardTitle>
                  Cash to UPI vs PayBingo ({data.custom ? "Custom Range" : "This Month"})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TransactionTypePieChart data={data.charts.typeDistribution} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>
                  Cash vs UPI Charge Collection ({data.custom ? "Custom Range" : "This Month"})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ChargeMethodPieChart data={data.charts.chargeMethodSplit} />
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <TransactionListSection
        mode="owner"
        title="All Shop Transactions"
        subtitle="Filter by type, charge method, user, date range, or search by ID/username."
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}
