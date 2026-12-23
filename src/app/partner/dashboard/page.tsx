"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { FiPlus } from "react-icons/fi";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { ExpenseRow } from "@/types";

interface PartnerDashboardData {
  today: {
    totalEntries: number;
    totalCollection: number;
    partnerShare: number;
    ownerShare: number;
    cashCollection: number;
    upiCollection: number;
  };
  month: {
    totalEntries: number;
    totalCollection: number;
    partnerEarnings: number;
  };
  expensesToday: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
    totalCount: number;
  };
  expensesMonth: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
    totalCount: number;
  };
  recentExpenses?: ExpenseRow[];
  balances: {
    netCash: number;
    netUpi: number;
    netCollection: number;
    adjustedOwnerShare: number;
    adjustedOwnerShareCash: number;
    adjustedOwnerShareUpi: number;
    isCalculated: boolean;
  };
}

export default function PartnerDashboardPage() {
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [recentExpenses, setRecentExpenses] = useState<ExpenseRow[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString("en-GB");
    }
  }, []);

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        month: "long",
        year: "numeric",
      }).format(new Date());
    } catch {
      return "This Month";
    }
  }, []);

  const load = useCallback(() => {
    fetch("/api/dashboard/partner")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load dashboard.");
        return j as PartnerDashboardData;
      })
      .then((j) => {
        setData(j);
        setRecentExpenses(j.recentExpenses ?? []);
      })
      .catch((err) => {
        const msg =
          err instanceof Error ? err.message : "Failed to load dashboard.";
        setError(msg);
        toast.error(msg);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="glass-card py-12 text-center text-sm text-danger">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72 rounded-md" />
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-md" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-md" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      {/* Welcome Header & Primary CTA */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="text-sm text-muted-foreground">
            Today&apos;s Date: {todayLabel} (Asia/Kolkata)
          </p>
        </div>
        <Button asChild className="w-full gap-2 sm:w-fit">
          <Link href="/partner/new-entry">
            <FiPlus className="h-4 w-4" />
            Create New Entry
          </Link>
        </Button>
      </section>

      {/* Today's Collection & Share Split (6 Cards) */}
      <section className="space-y-2.5">
        <h2 className="font-title text-[15px] font-semibold text-foreground">
          Today&apos;s Collection &amp; Earnings
        </h2>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 tabular-nums">
          <article className="glass-card flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-muted-foreground">
              Total Entries
            </span>
            <span className="font-headline text-xl font-bold text-foreground">
              {data.today.totalEntries}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-muted-foreground">
              Total Collection
            </span>
            <span className="font-headline text-xl font-bold text-success">
              {paiseToRupeesDisplay(data.today.totalCollection)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 border-primary/50 p-4">
            <span className="text-xs font-medium text-primary">
              Your Earnings
            </span>
            <span className="font-headline text-xl font-bold text-foreground">
              {paiseToRupeesDisplay(data.today.partnerShare)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-muted-foreground">
              Owner Share
            </span>
            <span className="font-headline text-xl font-bold text-secondary">
              {paiseToRupeesDisplay(data.today.ownerShare)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-muted-foreground">
              Cash Collection
            </span>
            <span className="font-headline text-xl font-bold text-foreground">
              {paiseToRupeesDisplay(data.today.cashCollection)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 p-4">
            <span className="text-xs font-medium text-muted-foreground">
              UPI Collection
            </span>
            <span className="font-headline text-xl font-bold text-foreground">
              {paiseToRupeesDisplay(data.today.upiCollection)}
            </span>
          </article>
        </div>
      </section>

      {/* Expense-Adjusted Balances (7 Cards) */}
      <section className="space-y-2.5">
        <h2 className="font-title text-[15px] font-semibold text-foreground">
          Expense-Adjusted Balances (Calculated)
        </h2>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 tabular-nums">
          <article className="flex flex-col gap-1 rounded-md border border-border bg-card/50 p-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              Personal Expenses
            </span>
            <span className="font-title text-base font-semibold text-danger">
              {paiseToRupeesDisplay(data.expensesToday.totalExpenses)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-md border border-border bg-card/50 p-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              Cash Expenses
            </span>
            <span className="font-title text-base font-semibold text-warning">
              {paiseToRupeesDisplay(data.expensesToday.cashExpenses)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-md border border-border bg-card/50 p-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              UPI Expenses
            </span>
            <span className="font-title text-base font-semibold text-warning">
              {paiseToRupeesDisplay(data.expensesToday.upiExpenses)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 border-primary/40 p-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              Net Cash
            </span>
            <span className="font-title text-base font-semibold text-foreground">
              {paiseToRupeesDisplay(data.balances.netCash)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 border-primary/40 p-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              Net UPI
            </span>
            <span className="font-title text-base font-semibold text-foreground">
              {paiseToRupeesDisplay(data.balances.netUpi)}
            </span>
          </article>

          <article className="glass-card flex flex-col gap-1 border-primary/40 p-3.5">
            <span className="text-xs font-medium text-muted-foreground">
              Net Collection
            </span>
            <span className="font-title text-base font-semibold text-success">
              {paiseToRupeesDisplay(data.balances.netCollection)}
            </span>
          </article>

          <article className="glass-card col-span-2 flex flex-col gap-1 border-primary/40 p-3.5 md:col-span-1">
            <span className="text-xs font-medium text-muted-foreground">
              Adjusted Owner
            </span>
            <span className="font-title text-base font-semibold text-secondary">
              {paiseToRupeesDisplay(data.balances.adjustedOwnerShare)}
            </span>
          </article>
        </div>
      </section>

      {/* Monthly Overview & Recent Personal Expenses */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="glass-card flex flex-col gap-4 p-5">
          <h2 className="font-title text-[15px] font-semibold text-foreground">
            Monthly Overview ({monthLabel})
          </h2>
          <div className="grid grid-cols-2 gap-3 tabular-nums">
            <div className="flex flex-col gap-1 rounded-md border border-border bg-background/50 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Monthly Entries
              </span>
              <span className="font-headline text-xl font-bold text-foreground">
                {data.month.totalEntries}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-md border border-border bg-background/50 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Monthly Collection
              </span>
              <span className="font-headline text-xl font-bold text-success">
                {paiseToRupeesDisplay(data.month.totalCollection)}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-md border border-border bg-background/50 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Monthly Your Earnings
              </span>
              <span className="font-headline text-xl font-bold text-primary">
                {paiseToRupeesDisplay(data.month.partnerEarnings)}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-md border border-border bg-background/50 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Monthly Expenses
              </span>
              <span className="font-headline text-xl font-bold text-danger">
                {paiseToRupeesDisplay(data.expensesMonth.totalExpenses)}
              </span>
            </div>
          </div>
        </article>

        <article className="glass-card flex flex-col gap-3 p-5">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-[15px] font-semibold text-foreground">
              Recent Personal Expenses
            </h2>
            <Link
              href="/partner/expenses"
              className="text-xs font-semibold text-secondary hover:underline"
            >
              View All
            </Link>
          </header>

          {!recentExpenses ? (
            <div className="space-y-2">
              <Skeleton className="h-12 rounded-md" />
              <Skeleton className="h-12 rounded-md" />
            </div>
          ) : recentExpenses.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No personal expenses recorded yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border/60 tabular-nums">
              {recentExpenses.map((exp) => (
                <div
                  key={exp._id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium text-foreground">
                      {exp.title}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {exp.category} · {exp.paymentMethod.toUpperCase()} ·{" "}
                      {formatDateTimeIST(exp.createdAt)}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold text-danger">
                    {paiseToRupeesDisplay(exp.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}