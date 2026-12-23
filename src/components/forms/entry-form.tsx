"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiLoader } from "react-icons/fi";
import { createEntrySchema, type CreateEntryInput } from "@/lib/validations/entry";
import type { z } from "zod";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import type { ServiceRow } from "@/types";

export function EntryForm({
  onCreated,
  role = "partner",
}: {
  onCreated: () => void;
  role?: "partner" | "worker";
}) {
  const [services, setServices] = useState<ServiceRow[]>([]);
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
    },
  });

  const serviceId = watch("serviceId");
  const selectedService = services.find((s) => s._id === serviceId);

  useEffect(() => {
    if (!selectedService) return;
    const methods = selectedService.allowedPaymentMethods?.length ? selectedService.allowedPaymentMethods : ["cash", "upi"];
    const current = watch("paymentMethod");
    if (!methods.includes(current)) {
      setValue("paymentMethod", methods[0] as "cash" | "upi", { shouldValidate: true });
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
        amount: undefined,
      });
      onCreated();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label>Service category</Label>
        <Controller
          control={control}
          name="serviceId"
          render={({ field }) => (
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
              <SelectContent>
                {services.map((s) => <SelectItem key={s._id} value={s._id}>{s.serviceName}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        />
        {errors.serviceId && <p className="text-xs text-danger">{errors.serviceId.message}</p>}
      </div>

      {selectedService && role !== "worker" && (
        <p className="rounded-md bg-white/5 px-3 py-2 text-xs text-muted-foreground">
          {selectedService.serviceType === "shared"
            ? `Shared service — you'll receive ${selectedService.partnerSharePercentage}% of the amount.`
            : "Non-shared service — 100% goes to the shop owner."}
        </p>
      )}

      {selectedService && (
        <div className="space-y-2">
          <Label>Payment method</Label>
          <div className="flex flex-wrap gap-5 rounded-md border border-border p-3">
            {(selectedService.allowedPaymentMethods?.length ? selectedService.allowedPaymentMethods : ["cash", "upi"]).map((method) => (
              <label key={method} className="flex cursor-pointer items-center gap-2 text-sm capitalize">
                <input type="radio" value={method} {...register("paymentMethod")} className="h-4 w-4 accent-primary" />
                {method}
              </label>
            ))}
          </div>
          {errors.paymentMethod && <p className="text-xs text-danger">{errors.paymentMethod.message}</p>}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="formName">Form name (optional)</Label>
        <Input id="formName" placeholder="e.g. John Doe - UPSC CSE 2026" {...register("formName")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Amount (₹)</Label>
        <Input id="amount" type="number" step="0.01" min={0} placeholder="0.00" {...register("amount")} />
        {errors.amount && <p className="text-xs text-danger">{errors.amount.message}</p>}
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
        Save entry
      </Button>
    </form>
  );
}
