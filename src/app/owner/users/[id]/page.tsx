"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FiArrowLeft } from "react-icons/fi";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import { cn, paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { UserRow, EntryRow } from "@/types";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function UserProfilePage() {
  const params = useParams<{ id: string }>();
  const [user, setUser] = useState<UserRow | null>(null);
  const [entries, setEntries] = useState<EntryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [toggling, setToggling] = useState(false);

  const loadUser = useCallback(() => {
    fetch(`/api/users/${params.id}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "User not found.");
        return j;
      })
      .then((j) => setUser(j.user ?? null))
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "User not found.";
        setError(msg);
        toast.error(msg);
      });
  }, [params.id]);

  useEffect(() => {
    loadUser();

    fetch(`/api/entries?userId=${params.id}&limit=50`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load entries.");
        return j;
      })
      .then((j) => setEntries(j.entries ?? []))
      .catch(() => setEntries([]));
  }, [params.id, loadUser]);

  async function handleToggleActive() {
    if (!user) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (res.ok) {
        toast.success(user.isActive ? "User deactivated." : "User activated.");
        loadUser();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error ?? "Could not update user.");
      }
    } catch {
      toast.error("Could not update user.");
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Back Breadcrumb */}
      <div>
        <Link
          href="/owner/users"
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
        >
          <FiArrowLeft className="h-3.5 w-3.5" />
          Users
        </Link>
      </div>

      {error ? (
        <div className="glass-card py-12 text-center text-sm text-danger">
          {error}
        </div>
      ) : !user ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-lg" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Profile Header Card */}
          <section className="glass-card flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "flex h-16 w-16 shrink-0 items-center justify-center rounded-full font-headline text-xl font-semibold",
                  !user.isActive
                    ? "bg-muted text-muted-foreground"
                    : user.role === "partner"
                      ? "border border-primary/40 bg-primary/20 text-foreground"
                      : "border border-secondary/40 bg-secondary/15 text-secondary"
                )}
              >
                {getInitials(user.name)}
              </div>

              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
                    {user.name}
                  </h1>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                      user.role === "partner"
                        ? "border border-primary/40 bg-primary/20 text-foreground"
                        : "border border-secondary/40 bg-secondary/15 text-secondary"
                    )}
                  >
                    {user.role}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      user.isActive
                        ? "border border-success/40 bg-success/15 text-success"
                        : "border border-danger/40 bg-danger/15 text-danger"
                    )}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <p className="font-mono text-xs text-muted-foreground">
                  @{user.username || "—"} · {user.mobile} · {user.email}
                </p>

                <p className="text-xs text-muted-foreground">
                  {user.address || "No address provided"} · Joined{" "}
                  {formatDateTimeIST(user.createdAt)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setResetOpen(true)}
                className="rounded-md border border-border bg-muted px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary/50"
              >
                Reset Password
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggleActive}
                className={cn(
                  "rounded-md px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50",
                  user.isActive
                    ? "border border-border bg-muted text-warning hover:border-warning/50"
                    : "border border-success/40 bg-success/15 text-success hover:bg-success/25"
                )}
              >
                {user.isActive ? "Deactivate" : "Activate"}
              </button>
            </div>
          </section>

          {/* Consolidated Financial Summary */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="glass-card flex flex-col gap-1.5 p-5">
              <span className="text-xs font-semibold text-muted-foreground">
                Today&apos;s Collection
              </span>
              <span className="font-headline text-2xl font-bold text-success tabular-nums">
                {paiseToRupeesDisplay(user.todayCollection ?? 0)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Cash: {paiseToRupeesDisplay(user.todayCashCollection ?? 0)} ·
                UPI: {paiseToRupeesDisplay(user.todayUpiCollection ?? 0)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1.5 p-5">
              <span className="text-xs font-semibold text-muted-foreground">
                This Month&apos;s Collection
              </span>
              <span className="font-headline text-2xl font-bold text-foreground tabular-nums">
                {paiseToRupeesDisplay(user.thisMonthCollection ?? 0)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Cash: {paiseToRupeesDisplay(user.thisMonthCashCollection ?? 0)}{" "}
                · UPI: {paiseToRupeesDisplay(user.thisMonthUpiCollection ?? 0)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1.5 p-5">
              <span className="text-xs font-semibold text-muted-foreground">
                Today&apos;s Personal Expenses
              </span>
              <span className="font-headline text-2xl font-bold text-danger tabular-nums">
                {paiseToRupeesDisplay(user.todayExpense ?? 0)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Cash: {paiseToRupeesDisplay(user.todayCashExpense ?? 0)} · UPI:{" "}
                {paiseToRupeesDisplay(user.todayUpiExpense ?? 0)}
              </span>
            </article>

            <article className="glass-card flex flex-col gap-1.5 p-5">
              <span className="text-xs font-semibold text-muted-foreground">
                This Month&apos;s Expenses
              </span>
              <span className="font-headline text-2xl font-bold text-warning tabular-nums">
                {paiseToRupeesDisplay(user.thisMonthExpense ?? 0)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Cash: {paiseToRupeesDisplay(user.thisMonthCashExpense ?? 0)} ·
                UPI: {paiseToRupeesDisplay(user.thisMonthUpiExpense ?? 0)}
              </span>
            </article>
          </section>

          {/* Recent Entry Activity */}
          <section className="space-y-3">
            <h2 className="font-title text-lg font-semibold text-foreground">
              Recent Entry Activity
            </h2>

            <div className="glass-card overflow-hidden">
              {!entries ? (
                <div className="space-y-2 p-5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 rounded-md" />
                  ))}
                </div>
              ) : entries.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No entries from this user yet.
                </p>
              ) : (
                <div className="w-full overflow-x-auto scrollbar-thin">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead className="border-b border-border bg-muted/60">
                      <tr>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Entry ID
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Service
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Customer Ref
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Method
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Amount
                        </th>
                        {user.role !== "worker" && (
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Partner Share
                          </th>
                        )}
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Owner Share
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Time (IST)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 tabular-nums">
                      {entries.map((e) => (
                        <tr
                          key={e._id}
                          className="transition-colors hover:bg-muted/40"
                        >
                          <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                            #{e._id.slice(-6).toUpperCase()}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-foreground">
                            {e.serviceName}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-muted-foreground">
                            {e.formName || "—"}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase",
                                e.paymentMethod === "cash"
                                  ? "border border-success/40 bg-success/15 text-success"
                                  : "border border-secondary/40 bg-secondary/15 text-secondary"
                              )}
                            >
                              {e.paymentMethod ?? "—"}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-success">
                            {paiseToRupeesDisplay(e.amount)}
                          </td>
                          {user.role !== "worker" && (
                            <td className="px-4 py-3.5 text-right font-mono text-sm text-primary">
                              {paiseToRupeesDisplay(e.partnerShare)}
                            </td>
                          )}
                          <td className="px-4 py-3.5 text-right font-mono text-sm text-foreground">
                            {paiseToRupeesDisplay(e.ownerShare)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs text-muted-foreground">
                            {formatDateTimeIST(e.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* Reset Password Modal */}
          <Dialog open={resetOpen} onOpenChange={setResetOpen}>
            <DialogContent className="max-w-md border-border bg-card">
              <DialogHeader className="border-b border-border pb-3">
                <DialogTitle className="font-headline text-xl font-semibold">
                  Reset Password
                </DialogTitle>
              </DialogHeader>
              <ResetPasswordForm
                userId={user._id}
                onSuccess={() => setResetOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}