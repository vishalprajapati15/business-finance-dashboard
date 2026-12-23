"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FiDollarSign,
  FiCreditCard,
  FiSmartphone,
  FiTrendingDown,
  FiUsers,
  FiUser,
  FiPlusCircle,
  FiUserPlus,
  FiBarChart2,
} from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface UserTodayRow {
  _id: string;
  name: string;
  username: string;
  collectionCash: number;
  collectionUpi: number;
  collectionTotal: number;
  expenseCash: number;
  expenseUpi: number;
  expenseTotal: number;
}

interface OwnerDashboardData {
  today: {
    totalCollection: number;
    cashCollection: number;
    upiCollection: number;
  };
  expensesToday: {
    totalExpenses: number;
    cashExpenses: number;
    upiExpenses: number;
  };
  balances: {
    netCash: number;
    netUpi: number;
    netCollection: number;
  };
  partnerBreakdown: UserTodayRow[];
  workerBreakdown: UserTodayRow[];
}

function sumRows(rows: UserTodayRow[]) {
  return rows.reduce(
    (acc, r) => ({
      collectionCash: acc.collectionCash + r.collectionCash,
      collectionUpi: acc.collectionUpi + r.collectionUpi,
      collectionTotal: acc.collectionTotal + r.collectionTotal,
      expenseCash: acc.expenseCash + r.expenseCash,
      expenseUpi: acc.expenseUpi + r.expenseUpi,
      expenseTotal: acc.expenseTotal + r.expenseTotal,
    }),
    {
      collectionCash: 0,
      collectionUpi: 0,
      collectionTotal: 0,
      expenseCash: 0,
      expenseUpi: 0,
      expenseTotal: 0,
    }
  );
}

function BreakdownTable({
  title,
  icon: Icon,
  rows,
  emptyLabel,
  totalLabel,
  colLabel,
}: {
  title: string;
  icon: typeof FiUser;
  rows: UserTodayRow[];
  emptyLabel: string;
  totalLabel: string;
  colLabel: string;
}) {
  const totals = sumRows(rows);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-outline/30 px-4 py-3.5 sm:px-5 sm:py-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4 text-secondary" />
          {title}
        </CardTitle>
        <span className="font-label text-xs font-medium text-muted-text">
          {rows.length} {totalLabel}
        </span>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-text">
            {emptyLabel}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{colLabel}</TableHead>
                <TableHead className="text-right">Cash</TableHead>
                <TableHead className="text-right">UPI</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Exp.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r._id}>
                  <TableCell>
                    <p className="font-medium leading-tight text-on-surface">
                      {r.name}
                    </p>
                    <p className="font-mono text-xs text-muted-text">
                      @{r.username}
                    </p>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium text-success tabular-nums">
                    {paiseToRupeesDisplay(r.collectionCash)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium text-secondary tabular-nums">
                    {paiseToRupeesDisplay(r.collectionUpi)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-on-surface tabular-nums">
                    {paiseToRupeesDisplay(r.collectionTotal)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-medium text-danger tabular-nums">
                    {paiseToRupeesDisplay(r.expenseTotal)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <tfoot className="border-t-2 border-outline/40 bg-surface-elevated/60">
              <tr>
                <td className="px-4 py-3 font-label text-xs font-semibold text-on-surface">
                  Total ({rows.length} {totalLabel})
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-success tabular-nums">
                  {paiseToRupeesDisplay(totals.collectionCash)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-secondary tabular-nums">
                  {paiseToRupeesDisplay(totals.collectionUpi)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-on-surface tabular-nums">
                  {paiseToRupeesDisplay(totals.collectionTotal)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-on-surface tabular-nums">
                  {paiseToRupeesDisplay(totals.expenseTotal)}
                </td>
              </tr>
            </tfoot>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default function OwnerDashboardPage() {
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/owner")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load dashboard.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        const msg =
          err instanceof Error ? err.message : "Failed to load dashboard.";
        setError(msg);
        toast.error(msg);
      });
  }, []);

  if (error) {
    return <p className="py-12 text-center text-sm text-danger">{error}</p>;
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Heading & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline text-2xl font-semibold text-on-background">
            Dashboard Overview
          </h1>
          <p className="font-body text-sm text-muted-text">
            Monitor today&apos;s shop collections, expenses, calculated net
            balances, and team performance.
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-2 min-[420px]:flex min-[420px]:flex-wrap sm:w-auto sm:items-center sm:gap-2.5">
          <Button asChild size="sm">
            <Link href="/owner/services">
              <FiPlusCircle className="h-4 w-4" />
              Add New Service
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href="/owner/users">
              <FiUserPlus className="h-4 w-4" />
              Create New User
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link href="/owner/reports">
              <FiBarChart2 className="h-4 w-4" />
              Financial Reports
            </Link>
          </Button>
        </div>
      </div>

      {/* Six Primary Stat Cards */}
      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Today's financial metrics"
      >
        <StatCard
          index={0}
          prominent
          label="Today's Net Revenue"
          value={paiseToRupeesDisplay(data.balances.netCollection)}
          subtitle={`Gross Coll: ${paiseToRupeesDisplay(data.today.totalCollection)} · Exp: ${paiseToRupeesDisplay(data.expensesToday.totalExpenses)}`}
          icon={FiDollarSign}
          accent="primary"
        />
        <StatCard
          index={1}
          label="Today's Net Cash Balance"
          value={paiseToRupeesDisplay(data.balances.netCash)}
          subtitle={`Calculated (Cash Coll: ${paiseToRupeesDisplay(data.today.cashCollection)})`}
          icon={FiCreditCard}
          accent="success"
        />
        <StatCard
          index={2}
          label="Today's Net UPI Balance"
          value={paiseToRupeesDisplay(data.balances.netUpi)}
          subtitle={`Calculated (UPI Coll: ${paiseToRupeesDisplay(data.today.upiCollection)})`}
          icon={FiSmartphone}
          accent="secondary"
        />
        <StatCard
          index={3}
          label="Today's Total Expenses"
          value={paiseToRupeesDisplay(data.expensesToday.totalExpenses)}
          subtitle="All shop & operator expenses"
          icon={FiTrendingDown}
          accent="danger"
        />
        <StatCard
          index={4}
          label="Today's Cash Expenses"
          value={paiseToRupeesDisplay(data.expensesToday.cashExpenses)}
          subtitle="Deducted from cash drawer"
          icon={FiCreditCard}
          accent="warning"
        />
        <StatCard
          index={5}
          label="Today's UPI Expenses"
          value={paiseToRupeesDisplay(data.expensesToday.upiExpenses)}
          subtitle="Paid via digital UPI"
          icon={FiSmartphone}
          accent="secondary"
        />
      </section>

      {/* Partner & Worker Performance Tables */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <BreakdownTable
          title="Partners (Today)"
          colLabel="Partner"
          icon={FiUser}
          rows={data.partnerBreakdown}
          emptyLabel="No partners found in your shop."
          totalLabel="Partners"
        />
        <BreakdownTable
          title="Workers (Today)"
          colLabel="Worker"
          icon={FiUsers}
          rows={data.workerBreakdown}
          emptyLabel="No workers found in your shop."
          totalLabel="Workers"
        />
      </section>
    </div>
  );
}
