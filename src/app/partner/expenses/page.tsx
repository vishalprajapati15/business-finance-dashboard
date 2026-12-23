"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FiTrendingDown,
  FiCreditCard,
  FiSmartphone,
  FiDollarSign,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { ExpenseListSection } from "@/components/expenses/expense-list-section";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface SummaryData {
  today: {
    revenue: number;
    cashRevenue: number;
    upiRevenue: number;
    expenses: number;
    cashExpenses: number;
    upiExpenses: number;
    expenseCount: number;
    netCash: number;
    netUpi: number;
    netCollection: number;
  };
  month: {
    expenses: number;
    cashExpenses: number;
    upiExpenses: number;
    expenseCount: number;
  };
}

export default function PartnerExpensesPage() {
  const [data, setData] = useState<SummaryData | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(() => {
    fetch("/api/expenses/summary")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load expenses.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Failed to load expenses.");
      });
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">My Expenses</h1>
          <p className="text-sm text-muted-foreground">
            View all expenses created by you with filters and expense-adjusted balances.
          </p>
        </div>
      </div>

      {!data ? (
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
            <StatCard
              index={0}
              label="Today's Expenses"
              value={paiseToRupeesDisplay(data.today.expenses)}
              subtitle={`${data.today.expenseCount} recorded`}
              icon={FiTrendingDown}
              accent="danger"
            />
            <StatCard
              index={1}
              label="Cash Expenses"
              value={paiseToRupeesDisplay(data.today.cashExpenses)}
              icon={FiCreditCard}
              accent="warning"
            />
            <StatCard
              index={2}
              label="UPI Expenses"
              value={paiseToRupeesDisplay(data.today.upiExpenses)}
              icon={FiSmartphone}
              accent="secondary"
            />
            <StatCard
              index={3}
              label="Net Cash (Today)"
              value={paiseToRupeesDisplay(data.today.netCash)}
              subtitle="Calculated"
              icon={FiCreditCard}
              accent="success"
            />
            <StatCard
              index={4}
              label="Net UPI (Today)"
              value={paiseToRupeesDisplay(data.today.netUpi)}
              subtitle="Calculated"
              icon={FiSmartphone}
              accent="primary"
            />
            <StatCard
              index={5}
              label="Net Collection"
              value={paiseToRupeesDisplay(data.today.netCollection)}
              subtitle={`Month exp: ${paiseToRupeesDisplay(data.month.expenses)}`}
              icon={FiDollarSign}
              accent="success"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Calculated balances deduct your Cash/UPI expenses from your today&apos;s Cash/UPI collections and owner&apos;s share.
          </p>
        </>
      )}

      <ExpenseListSection
        mode="partner"
        title="My Expense History"
        subtitle="Only expenses created by you are visible here."
        refreshTrigger={refreshKey}
        onDataChanged={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
