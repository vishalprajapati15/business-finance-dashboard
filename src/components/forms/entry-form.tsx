"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiLoader, FiSearch, FiX } from "react-icons/fi";
import { createEntrySchema } from "@/lib/validations/entry";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ServiceRow } from "@/types";

function scoreService(service: ServiceRow, rawQuery: string): number {
  const needle = rawQuery.toLowerCase().trim();
  if (!needle) return 0;

  const name = service.serviceName.toLowerCase();
  const desc = (service.description ?? "").toLowerCase();
  const words = needle.split(/\s+/).filter(Boolean);

  let score = 0;
  if (name === needle) score += 100;
  else if (name.startsWith(needle)) score += 60;
  else if (name.includes(needle)) score += 40;
  if (desc.includes(needle)) score += 20;

  for (const word of words) {
    if (name.includes(word)) score += 12;
    if (desc.includes(word)) score += 6;
  }
  return score;
}

export function EntryForm({
  onCreated,
  role = "partner",
}: {
  onCreated?: () => void;
  role?: "partner" | "worker";
}) {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<
    z.input<typeof createEntrySchema>,
    unknown,
    z.output<typeof createEntrySchema>
  >({
    resolver: zodResolver(createEntrySchema),
    defaultValues: {
      serviceId: "",
      formName: "",
      paymentMethod: "cash",
      amount: "",
    },
  });

  const serviceId = watch("serviceId");
  const selectedService = services.find((s) => s._id === serviceId);
  const hasQuery = searchQuery.trim().length > 0;

  const filteredServices = useMemo(() => {
    const scored = services.map((service, index) => ({
      service,
      index,
      score: scoreService(service, searchQuery),
    }));

    if (!hasQuery) return scored;

    return scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.index - b.index);
  }, [services, searchQuery, hasQuery]);

  useEffect(() => {
    if (!selectedService) return;
    const methods = selectedService.allowedPaymentMethods?.length
      ? selectedService.allowedPaymentMethods
      : ["cash", "upi"];
    const current = watch("paymentMethod");
    if (!methods.includes(current)) {
      setValue("paymentMethod", methods[0] as "cash" | "upi", {
        shouldValidate: true,
      });
    }
  }, [selectedService, setValue, watch]);

  useEffect(() => {
    fetch("/api/services?activeOnly=true")
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load services.");
        return r.json();
      })
      .then((j) => setServices(j.services ?? []))
      .catch(() => toast.error("Could not load active services."));
  }, []);

  async function onSubmit(data: z.output<typeof createEntrySchema>) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Something went wrong.");
        return;
      }
      toast.success("Entry saved.");
      reset({
        serviceId: "",
        formName: "",
        paymentMethod: "cash",
        amount: "",
      });
      setSearchQuery("");
      onCreated?.();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="service-search">Service category</Label>
          <span className="rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs tabular-nums text-muted-foreground">
            {hasQuery
              ? `${filteredServices.length} of ${services.length} matched`
              : `${services.length} services`}
          </span>
        </div>

        {/* Search & sort input */}
        <div className="relative">
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="service-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by service name or description..."
            className="border-border bg-surface-elevated/60 pl-9 pr-9 text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/40"
          />
          {hasQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
            >
              <FiX className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Compact list (matching services only when searching; name + description) */}
        <div
          role="radiogroup"
          aria-label="Service category"
          className="scrollbar-thin flex max-h-72 flex-col gap-2 overflow-y-auto pr-1"
        >
          {filteredServices.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-outline/50 bg-surface-elevated/50 px-3 py-5 text-center">
              <p className="text-xs text-muted-foreground">
                {hasQuery
                  ? `No services match "${searchQuery.trim()}".`
                  : "No active services available."}
              </p>
              {hasQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            filteredServices.map(({ service }) => {
              const isSelected = serviceId === service._id;

              return (
                <button
                  key={service._id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() =>
                    setValue("serviceId", service._id, { shouldValidate: true })
                  }
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors",
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-surface-elevated/50 text-foreground hover:border-primary/40 hover:bg-surface-elevated"
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-sm font-medium leading-tight text-foreground">
                      {service.serviceName}
                    </div>
                    {service.description && (
                      <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">
                        {service.description}
                      </p>
                    )}
                  </div>
                  {hasQuery && (
                    <span className="shrink-0 rounded-full border border-primary/30 bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-foreground">
                      Match
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {errors.serviceId && (
          <p className="text-xs text-danger">{errors.serviceId.message}</p>
        )}
      </div>

      {selectedService && role !== "worker" && (
        <p className="rounded-md border border-border bg-surface-elevated/50 px-3 py-2 text-xs text-muted-foreground">
          {selectedService.serviceType === "shared"
            ? `Shared service — you'll receive ${selectedService.partnerSharePercentage}% of the amount.`
            : "Non-shared service — 100% goes to the shop owner."}
        </p>
      )}

      {selectedService && (
        <div className="space-y-2">
          <Label>Payment method</Label>
          <div className="flex flex-wrap gap-5 rounded-md border border-border bg-surface-elevated/40 p-3">
            {(selectedService.allowedPaymentMethods?.length
              ? selectedService.allowedPaymentMethods
              : ["cash", "upi"]
            ).map((method) => (
              <label
                key={method}
                className="flex cursor-pointer items-center gap-2 text-sm capitalize"
              >
                <input
                  type="radio"
                  value={method}
                  {...register("paymentMethod")}
                  className="h-4 w-4 accent-primary"
                />
                {method}
              </label>
            ))}
          </div>
          {errors.paymentMethod && (
            <p className="text-xs text-danger">{errors.paymentMethod.message}</p>
          )}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="formName">Form name (optional)</Label>
        <Input
          id="formName"
          placeholder="e.g. John Doe - UPSC CSE 2026"
          {...register("formName")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount (₹)</Label>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <Input
              id="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={field.value == null ? "" : String(field.value)}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "" || /^\d*\.?\d{0,2}$/.test(value)) {
                  field.onChange(value);
                }
              }}
              onBlur={field.onBlur}
              ref={field.ref}
            />
          )}
        />
        {errors.amount && (
          <p className="text-xs text-danger">{errors.amount.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
        Save entry
      </Button>
    </form>
  );
}