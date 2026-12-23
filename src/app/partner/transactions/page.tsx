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
import { Skeleton } from "@/components/ui/skeleton";
import {
  DailyTransactionVolumeChart,
  ChargeMethodPieChart,
  type DailyVolumePoint,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">My Transactions</h1>
          <p className="text-sm text-muted-foreground">
            View all transactions created by you with filters and track service charges.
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
        </>
      )}

      <TransactionListSection
        mode="partner"
        title="My Transaction History"
        subtitle="Only transactions created by you are visible here."
        refreshTrigger={refreshKey}
        onDataChanged={handleChanged}
      />
    </div>
  );
}
