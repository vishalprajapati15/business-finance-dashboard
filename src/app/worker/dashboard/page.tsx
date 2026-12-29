"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { FiPlus } from "react-icons/fi";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateIST, formatTimeIST } from "@/lib/date-utils";

interface WorkerDashboardData {
  workerName?: string;
  today: {
    totalEntries: number;
    totalCollection: number;
    cashCollection: number;
    upiCollection: number;
  };
  month: {
    totalEntries: number;
    totalCollection: number;
    netMonthly: number;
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
  recentExpenses?: RecentExpense[];
  balances: {
    netCash: number;
    netUpi: number;
    netCollection: number;
    isCalculated: boolean;
  };
}

interface RecentExpense {
  _id: string;
  title: string;
  category: string;
  amount: number;
  paymentMethod: "cash" | "upi";
  createdAt: string;
}

export default function WorkerDashboardPage() {
  const [data, setData] = useState<WorkerDashboardData | null>(null);
  const [recentExpenses, setRecentExpenses] = useState<RecentExpense[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/dashboard/worker")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load dashboard.");
        return j as WorkerDashboardData;
      })
      .then((dashData) => {
        setData(dashData);
        setRecentExpenses(dashData.recentExpenses ?? []);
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

  const now = new Date();
  const todayLabel = formatDateIST(now);
  const monthLabel = now.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    month: "long",
    year: "numeric",
  });

  if (error) {
    return (
      <div className="rounded-xl border border-[#F87171]/40 bg-[#0C1530] p-6 text-center text-sm text-[#F87171]">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <Skeleton className="h-14 w-72 rounded-xl" />
          <Skeleton className="h-11 w-48 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Welcome + Primary CTA */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#EDF0FF]">
            {data.workerName
              ? `Welcome back, ${data.workerName}`
              : "Worker Dashboard"}
          </h1>
          <p className="text-sm text-[#96A6C8]">
            Today&apos;s Date: {todayLabel} (Asia/Kolkata)
          </p>
        </div>

        <Link
          href="/worker/new-entry"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-primary px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:w-fit"
        >
          <FiPlus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          <span>Create New Entry</span>
        </Link>
      </section>

      {/* Today's Service Collection */}
      <section className="flex flex-col gap-2.5">
        <h2 className="text-[15px] font-semibold text-[#EDF0FF]">
          Today&apos;s Service Collection
        </h2>
        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
          <article className="flex flex-col gap-1 rounded-xl border border-[#1F2F5C] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Total Entries
            </span>
            <span className="text-xl font-semibold tabular-nums text-[#EDF0FF]">
              {data.today.totalEntries}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#10B981] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#10B981]">
              Total Collection
            </span>
            <span className="text-xl font-semibold tabular-nums text-[#10B981]">
              {paiseToRupeesDisplay(data.today.totalCollection)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#1F2F5C] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Cash Collection
            </span>
            <span className="text-xl font-semibold tabular-nums text-[#EDF0FF]">
              {paiseToRupeesDisplay(data.today.cashCollection)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#1F2F5C] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              UPI Collection
            </span>
            <span className="text-xl font-semibold tabular-nums text-[#38BDF8]">
              {paiseToRupeesDisplay(data.today.upiCollection)}
            </span>
          </article>
        </div>
      </section>

      {/* Expense-Adjusted Balances */}
      <section className="flex flex-col gap-2.5">
        <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
          <h2 className="text-[15px] font-semibold text-[#EDF0FF]">
            Expense-Adjusted Balances (Calculated)
          </h2>
          <span className="text-xs text-[#96A6C8]">
            Calculated from today&apos;s entries minus recorded expenses
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          <article className="flex flex-col gap-1 rounded-xl border border-[#1F2F5C] bg-[#132044] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Personal Expenses
            </span>
            <span className="text-[15px] font-semibold tabular-nums text-[#F87171]">
              {paiseToRupeesDisplay(data.expensesToday.totalExpenses)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#1F2F5C] bg-[#132044] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Cash Expenses
            </span>
            <span className="text-[15px] font-semibold tabular-nums text-[#FB923C]">
              {paiseToRupeesDisplay(data.expensesToday.cashExpenses)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#1F2F5C] bg-[#132044] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              UPI Expenses
            </span>
            <span className="text-[15px] font-semibold tabular-nums text-[#96A6C8]">
              {paiseToRupeesDisplay(data.expensesToday.upiExpenses)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#27396B] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Net Cash
            </span>
            <span className="text-[15px] font-semibold tabular-nums text-[#EDF0FF]">
              {paiseToRupeesDisplay(data.balances.netCash)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#27396B] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Net UPI
            </span>
            <span className="text-[15px] font-semibold tabular-nums text-[#38BDF8]">
              {paiseToRupeesDisplay(data.balances.netUpi)}
            </span>
          </article>

          <article className="flex flex-col gap-1 rounded-xl border border-[#27396B] bg-[#0C1530] p-4">
            <span className="text-xs font-medium text-[#96A6C8]">
              Net Collection
            </span>
            <span className="text-[15px] font-semibold tabular-nums text-[#10B981]">
              {paiseToRupeesDisplay(data.balances.netCollection)}
            </span>
          </article>
        </div>
      </section>

      {/* Monthly Overview & Recent Expenses */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="flex flex-col gap-4 rounded-xl border border-[#1F2F5C] bg-[#0C1530] p-6">
          <h2 className="text-[15px] font-semibold text-[#EDF0FF]">
            Monthly Overview ({monthLabel})
          </h2>
          <div className="grid grid-cols-2 gap-4 tabular-nums">
            <div className="flex flex-col gap-1 rounded-lg border border-[#1F2F5C] bg-[#132044] p-3">
              <span className="text-xs font-medium text-[#96A6C8]">
                Monthly Entries
              </span>
              <span className="text-xl font-semibold text-[#EDF0FF]">
                {data.month.totalEntries}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-lg border border-[#1F2F5C] bg-[#132044] p-3">
              <span className="text-xs font-medium text-[#96A6C8]">
                Monthly Collection
              </span>
              <span className="text-xl font-semibold text-[#10B981]">
                {paiseToRupeesDisplay(data.month.totalCollection)}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-lg border border-[#1F2F5C] bg-[#132044] p-3">
              <span className="text-xs font-medium text-[#96A6C8]">
                Monthly Expenses
              </span>
              <span className="text-xl font-semibold text-[#F87171]">
                {paiseToRupeesDisplay(data.expensesMonth.totalExpenses)}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-lg border border-[#1F2F5C] bg-[#132044] p-3">
              <span className="text-xs font-medium text-[#96A6C8]">
                Net Monthly
              </span>
              <span className="text-xl font-semibold text-[#38BDF8]">
                {paiseToRupeesDisplay(data.month.netMonthly)}
              </span>
            </div>
          </div>
        </article>

        <article className="flex flex-col gap-4 rounded-xl border border-[#1F2F5C] bg-[#0C1530] p-6">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[#EDF0FF]">
              Recent Personal Expenses
            </h2>
            <Link
              href="/worker/expenses"
              className="text-xs font-semibold text-[#38BDF8] hover:underline"
            >
              View All
            </Link>
          </header>

          {recentExpenses.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#96A6C8]">
              No personal expenses recorded yet.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-[#1F2F5C] tabular-nums">
              {recentExpenses.map((exp) => (
                <div
                  key={exp._id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm text-[#EDF0FF]">
                      {exp.title}
                    </span>
                    <span className="text-xs text-[#96A6C8]">
                      {exp.category} ·{" "}
                      {exp.paymentMethod === "upi" ? "UPI" : "Cash"} ·{" "}
                      {formatDateIST(exp.createdAt)}{" "}
                      {formatTimeIST(exp.createdAt)}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-[#F87171]">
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