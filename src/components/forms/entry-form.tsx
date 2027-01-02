"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiCheckSquare, FiLoader, FiSearch, FiX } from "react-icons/fi";
import { createEntrySchema } from "@/lib/validations/entry";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const submittingRef = useRef(false); // locks instantly, unlike state
  const searchInputRef = useRef<HTMLInputElement>(null);
  const selectedOptionRef = useRef<HTMLButtonElement>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    setFocus,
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
  // The search bar shows the selected service's original name.
  const searchValue = selectedService?.serviceName ?? searchQuery;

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

  function selectService(id: string) {
    setValue("serviceId", id, { shouldValidate: true });
    setSearchQuery("");
  }

  function clearSearch() {
    setValue("serviceId", "");
    setSearchQuery("");
    searchInputRef.current?.focus();
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault(); // Enter in the search bar never saves the entry
    if (e.repeat) return;

    if (selectedService) {
      setFocus("amount");
    } else if (hasQuery && filteredServices.length > 0) {
      selectService(filteredServices[0].service._id);
      requestAnimationFrame(() => searchInputRef.current?.select());
    }
  }

  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter") return;
    if (e.repeat) {
      e.preventDefault();
    } else if (e.target instanceof HTMLInputElement && e.target.type === "radio") {
      e.preventDefault();
      e.currentTarget.requestSubmit();
    }
  }


  useEffect(() => {
    selectedOptionRef.current?.scrollIntoView({ block: "nearest" });
  }, [serviceId]);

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
      .catch(() => toast.error("Could not load active services."))
      .finally(() => setLoading(false));
  }, [reloadKey]);

  async function onSubmit(data: z.output<typeof createEntrySchema>) {
    if (submittingRef.current) return;
    submittingRef.current = true;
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
      setReloadKey((k) => k + 1); // reload so the new score re-sorts the list
      onCreated?.();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      onKeyDown={handleFormKeyDown}
      className="space-y-4"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="service-search">Service category</Label>
        </div>

        {/* Search & sort input */}
        <div className="relative">
          <FiSearch
            className={cn(
              "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2",
              selectedService ? "text-success" : "text-muted-foreground"
            )}
          />
          <Input
            id="service-search"
            type="text"
            ref={searchInputRef}
            autoComplete="off"
            value={searchValue}
            onChange={(e) => {
              if (selectedService) setValue("serviceId", "");
              setSearchQuery(e.target.value);
            }}
            onKeyDown={handleSearchKeyDown}
            onFocus={(e) => selectedService && e.target.select()}
            onClick={(e) => selectedService && e.currentTarget.select()}
            placeholder="Search by service name or description..."
            className={cn(
              "border-border bg-surface-elevated/60 pl-9 pr-9 text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-primary/40",
              selectedService &&
              "border-success/50 bg-success/15 font-medium text-success focus-visible:border-success focus-visible:ring-success/40"
            )}
          />
          {(hasQuery || selectedService) && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground"
            >
              <FiX className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label="Service category"
          className="scrollbar-thin flex max-h-72 flex-col gap-2 overflow-y-auto pr-1"
        >
          {loading ? (
            <div className="flex justify-center py-6">
              <Skeleton loaderKey="entryServices" variant="inline" />
            </div>
          ) : filteredServices.length === 0 ? (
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
                  ref={isSelected ? selectedOptionRef : undefined}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => selectService(service._id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors",
                    isSelected
                      ? "border-success/50 bg-success/15 text-success"
                      : "border-border bg-surface-elevated/50 text-foreground hover:border-primary/40 hover:bg-surface-elevated"
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div
                      className={cn("text-sm font-medium leading-tight",
                        isSelected ? "text-success" : "text-foreground"
                      )}
                    >
                      {service.serviceName}
                    </div>
                    {service.description && (
                      <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">
                        {service.description}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <FiCheckSquare className="h-5 w-5 shrink-0 text-success" />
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
        {submitting ? "Saving..." : "Save entry"}
      </Button>
    </form>
  );
}