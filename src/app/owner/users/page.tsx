"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { FiUserPlus, FiSearch } from "react-icons/fi";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UserForm } from "@/components/forms/user-form";
import { EditUserForm } from "@/components/forms/edit-user-form";
import { ResetPasswordForm } from "@/components/forms/reset-password-form";
import { cn, paiseToRupeesDisplay } from "@/lib/utils";
import type { UserRow } from "@/types";

type DialogMode = "create" | "edit" | "reset" | null;
type RoleTab = "all" | "partner" | "worker";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function OwnerUsersPage() {
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [tab, setTab] = useState<RoleTab>("all");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<DialogMode>(null);
  const [active, setActive] = useState<UserRow | undefined>(undefined);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/users")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load users.");
        return j;
      })
      .then((j) => setUsers(j.users ?? []))
      .catch((err) => {
        setUsers([]);
        toast.error(
          err instanceof Error ? err.message : "Failed to load users."
        );
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleActive(user: UserRow) {
    setTogglingId(user._id);
    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      if (res.ok) {
        toast.success(user.isActive ? "User deactivated." : "User activated.");
        load();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error ?? "Could not update user.");
      }
    } catch {
      toast.error("Could not update user.");
    } finally {
      setTogglingId(null);
    }
  }

  const stats = useMemo(() => {
    const list = users ?? [];
    return {
      total: list.length,
      partners: list.filter((u) => u.role === "partner").length,
      workers: list.filter((u) => u.role === "worker").length,
      active: list.filter((u) => u.isActive).length,
      inactive: list.filter((u) => !u.isActive).length,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      const roleMatch = tab === "all" || u.role === tab;
      if (!roleMatch) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        (u.username ?? "").toLowerCase().includes(q) ||
        u.mobile.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, tab, search]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
            Partners &amp; Workers
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage operator accounts, reset passwords, and review individual
            collection totals.
          </p>
        </div>
        <Button
          onClick={() => {
            setActive(undefined);
            setMode("create");
          }}
          className="w-full gap-2 sm:w-fit"
        >
          <FiUserPlus className="h-4 w-4" />
          Add User
        </Button>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <article className="glass-card flex flex-col gap-1 p-4">
          <span className="text-xs font-semibold text-muted-foreground">
            Total Partners
          </span>
          <span className="font-headline text-2xl font-bold text-primary tabular-nums">
            {users ? stats.partners : "—"}
          </span>
        </article>
        <article className="glass-card flex flex-col gap-1 p-4">
          <span className="text-xs font-semibold text-muted-foreground">
            Total Workers
          </span>
          <span className="font-headline text-2xl font-bold text-secondary tabular-nums">
            {users ? stats.workers : "—"}
          </span>
        </article>
        <article className="glass-card flex flex-col gap-1 p-4">
          <span className="text-xs font-semibold text-muted-foreground">
            Active Users
          </span>
          <span className="font-headline text-2xl font-bold text-success tabular-nums">
            {users ? stats.active : "—"}
          </span>
        </article>
        <article className="glass-card flex flex-col gap-1 p-4">
          <span className="text-xs font-semibold text-muted-foreground">
            Inactive Users
          </span>
          <span className="font-headline text-2xl font-bold text-danger tabular-nums">
            {users ? stats.inactive : "—"}
          </span>
        </article>
      </section>

      {/* Filter Tabs & Search */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          className="inline-flex w-full max-w-full overflow-x-auto scrollbar-thin rounded-md border border-border bg-card/80 p-1 sm:w-fit"
          role="tablist"
          aria-label="Filter team members by role"
        >
          {(
            [
              { key: "all", label: `All Users (${stats.total})` },
              { key: "partner", label: `Partners (${stats.partners})` },
              { key: "worker", label: `Workers (${stats.workers})` },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => setTab(item.key)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-sm px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5",
                tab === item.key
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative flex w-full items-center sm:w-72">
          <FiSearch className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or username..."
            className="w-full rounded-md border border-border bg-background/70 py-2 pl-9 pr-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      </section>

      {/* Users Table */}
      <section className="glass-card overflow-hidden">
        {!users ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-md" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            {search.trim()
              ? "No team members match your search."
              : "No users here yet. Click Add User to create one."}
          </p>
        ) : (
          <div className="w-full overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead className="border-b border-border bg-muted/60">
                <tr>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    User
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Contact
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Role
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Today
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    This Month
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {filtered.map((u) => {
                  const isPartner = u.role === "partner";
                  return (
                    <tr
                      key={u._id}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                              !u.isActive
                                ? "bg-muted text-muted-foreground"
                                : isPartner
                                  ? "border border-primary/40 bg-primary/20 text-foreground"
                                  : "border border-secondary/40 bg-secondary/15 text-secondary"
                            )}
                          >
                            {getInitials(u.name)}
                          </div>
                          <div className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium text-foreground">
                              {u.name}
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              @{u.username || "—"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <span className="text-sm text-foreground">
                            {u.mobile}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {u.email}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                            isPartner
                              ? "border border-primary/40 bg-primary/20 text-foreground"
                              : "border border-secondary/40 bg-secondary/15 text-secondary"
                          )}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            u.isActive
                              ? "border border-success/40 bg-success/15 text-success"
                              : "border border-danger/40 bg-danger/15 text-danger"
                          )}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td
                        className={cn(
                          "px-4 py-3.5 text-right font-mono text-sm font-semibold",
                          u.isActive ? "text-success" : "text-muted-foreground"
                        )}
                      >
                        {paiseToRupeesDisplay(u.todayCollection ?? 0)}
                      </td>

                      <td
                        className={cn(
                          "px-4 py-3.5 text-right font-mono text-sm",
                          u.isActive
                            ? "text-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {paiseToRupeesDisplay(u.thisMonthCollection ?? 0)}
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/owner/users/${u._id}`}
                            className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-secondary transition-colors hover:border-secondary/60"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setActive(u);
                              setMode("edit");
                            }}
                            className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActive(u);
                              setMode("reset");
                            }}
                            className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/50"
                          >
                            Reset Pwd
                          </button>
                          <button
                            type="button"
                            disabled={togglingId === u._id}
                            onClick={() => toggleActive(u)}
                            className={cn(
                              "rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50",
                              u.isActive
                                ? "border border-border bg-muted text-warning hover:border-warning/50"
                                : "border border-success/40 bg-success/15 text-success hover:bg-success/25"
                            )}
                          >
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add User Modal */}
      <Dialog open={mode === "create"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-w-lg border-border bg-card">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="font-headline text-xl font-semibold">
              Add Team Member
            </DialogTitle>
          </DialogHeader>
          <UserForm
            onCancel={() => setMode(null)}
            onSuccess={() => {
              setMode(null);
              load();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={mode === "edit"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-w-lg border-border bg-card">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="font-headline text-xl font-semibold">
              Edit Team Member
            </DialogTitle>
          </DialogHeader>
          {active && (
            <EditUserForm
              user={active}
              onSuccess={() => {
                setMode(null);
                load();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog open={mode === "reset"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent className="max-w-md border-border bg-card">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="font-headline text-xl font-semibold">
              Reset Password
            </DialogTitle>
          </DialogHeader>
          {active && (
            <ResetPasswordForm
              userId={active._id}
              onSuccess={() => setMode(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}