"use client";

import { useEffect, useState, useCallback } from "react";
import { FiPlus, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ServiceForm } from "@/components/forms/service-form";
import { cn } from "@/lib/utils";
import type { ServiceRow } from "@/types";

const PAGE_SIZE = 15;

export default function OwnerServicesPage() {
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceRow | undefined>(undefined);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil((services?.length ?? 0) / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const load = useCallback(() => {
    fetch("/api/services")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load services.");
        return j;
      })
      .then((j) => setServices(j.services ?? []))
      .catch((err) => {
        setServices([]);
        toast.error(
          err instanceof Error ? err.message : "Failed to load services."
        );
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openEdit(service: ServiceRow) {
    setEditing(service);
    setDialogOpen(true);
  }

  async function toggleActive(service: ServiceRow) {
    setTogglingId(service._id);
    try {
      const res = await fetch(`/api/services/${service._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      if (res.ok) {
        toast.success(
          service.isActive ? "Service deactivated." : "Service activated."
        );
        load();
      } else {
        const j = await res.json().catch(() => ({}));
        toast.error(j.error ?? "Could not update service.");
      }
    } catch {
      toast.error("Could not update service.");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1 className="font-headline text-2xl font-bold tracking-tight text-foreground">
            Digital Services Catalog
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure Shared and Non-Shared services. Deactivating a service
            preserves all historical entries.
          </p>
        </div>
        <Button onClick={openCreate} className="w-fit gap-2">
          <FiPlus className="h-4 w-4" />
          Add Service
        </Button>
      </section>

      {/* Service Cards Grid */}
      {!services ? <Skeleton loaderKey="ownerServices" /> : services.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center gap-3 py-14 text-center">
          <p className="text-sm text-muted-foreground">
            No services yet. Create your first digital service to get started.
          </p>
          <Button onClick={openCreate} size="sm" className="gap-2">
            <FiPlus className="h-4 w-4" />
            Add Service
          </Button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((s) => {
            const isShared = s.serviceType === "shared";
            const partnerPct = isShared ? s.partnerSharePercentage ?? 0 : 0;
            const partnerAmt = Math.round((1000 * partnerPct) / 100);
            const ownerAmt = 1000 - partnerAmt;
            const methods = s.allowedPaymentMethods?.length
              ? s.allowedPaymentMethods
              : (["cash", "upi"] as const);
            const hasCash = methods.includes("cash");
            const hasUpi = methods.includes("upi");

            return (
              <article
                key={s._id}
                className={cn(
                  "flex flex-col justify-between gap-4 rounded-lg border border-border p-5 backdrop-blur-xl transition-colors",
                  s.isActive
                    ? "bg-card/85 shadow-card hover:border-primary/40"
                    : "bg-card/50 opacity-85"
                )}
              >
                <div className="flex flex-col gap-3">
                  {/* Card Header */}
                  <header className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <h2 className="font-title text-[15px] font-semibold leading-snug text-foreground">
                        {s.serviceName}
                      </h2>
                      <span
                        className={cn(
                          "w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          isShared
                            ? "border border-primary/40 bg-primary/20 text-foreground"
                            : "border border-border bg-muted text-foreground"
                        )}
                      >
                        {isShared
                          ? `Shared · ${partnerPct}% Partner`
                          : "Non-Shared · 100% Owner"}
                      </span>
                    </div>

                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        s.isActive
                          ? "border border-success/40 bg-success/15 text-success"
                          : "border border-danger/40 bg-danger/15 text-danger"
                      )}
                    >
                      {s.isActive ? "Active" : "Inactive"}
                    </span>
                  </header>

                  {/* Description */}
                  {s.description ? (
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {s.description}
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground/70">
                      {s.isActive
                        ? "No description added."
                        : "Hidden from new entry forms; past records preserved."}
                    </p>
                  )}

                  {/* Example Split Box (shown on active services) */}
                  {s.isActive && (
                    <div className="flex flex-col gap-1 rounded-md border border-border bg-background/60 p-3">
                      <span className="text-xs font-medium text-muted-foreground">
                        {isShared
                          ? "Example ₹1,000 Split (Partner Entry)"
                          : "Example ₹1,000 Split"}
                      </span>
                      <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                        Partner Share: ₹{partnerAmt.toLocaleString("en-IN")} ·
                        Owner Share: ₹{ownerAmt.toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}

                  {/* Allowed Payment Method Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {hasCash && hasUpi ? (
                      <>
                        <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                          Cash
                        </span>
                        <span className="rounded-full border border-secondary/40 bg-secondary/15 px-2.5 py-0.5 text-xs font-medium text-secondary">
                          UPI
                        </span>
                      </>
                    ) : hasUpi ? (
                      <span className="rounded-full border border-secondary/40 bg-secondary/15 px-2.5 py-0.5 text-xs font-medium text-secondary">
                        UPI Only
                      </span>
                    ) : (
                      <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                        Cash Only
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <footer className="flex items-center justify-end gap-2 border-t border-border pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="rounded-md border border-border bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-muted/80"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === s._id}
                    onClick={() => toggleActive(s)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50",
                      s.isActive
                        ? "border border-border bg-muted text-warning hover:border-warning/50"
                        : "border border-success/40 bg-success/15 text-success hover:bg-success/25"
                    )}
                  >
                    {s.isActive ? "Deactivate" : "Activate"}
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}

      {/* Pagination */}
      {services && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Page {currentPage} of {totalPages} · {services.length} total services
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setPage(currentPage - 1)}
            >
              <FiChevronLeft className="h-4 w-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
              <FiChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Add / Edit Service Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg border-border bg-card">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="font-headline text-xl font-semibold">
              {editing ? "Edit Service" : "Add Service"}
            </DialogTitle>
          </DialogHeader>
          <ServiceForm
            initial={editing}
            onCancel={() => setDialogOpen(false)}
            onSuccess={() => {
              setDialogOpen(false);
              load();
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}