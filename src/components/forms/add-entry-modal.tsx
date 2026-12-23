"use client";

import { useState, useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiPlusCircle, FiLoader, FiCreditCard, FiSmartphone } from "react-icons/fi";
import type { z } from "zod";
import { createEntrySchema } from "@/lib/validations/entry";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ServiceRow } from "@/types";

interface AddEntryModalProps {
  role: "partner" | "worker";
  onCreated: () => void;
  triggerLabel?: string;
  triggerClassName?: string;
}

export function AddEntryModal({
  role,
  onCreated,
  triggerLabel = "Add Entry",
  triggerClassName,
}: AddEntryModalProps) {
  const [open, setOpen] = useState(false);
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
  const selectedMethod = watch("paymentMethod");
  const selectedService = services.find((s) => s._id === serviceId);
  const allowedMethods = selectedService?.allowedPaymentMethods?.length
    ? selectedService.allowedPaymentMethods
    : ["cash", "upi"];

  useEffect(() => {
    if (!open) return;
    fetch("/api/services?activeOnly=true")
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load services.");
        return r.json();
      })
      .then((j) => setServices(j.services ?? []))
      .catch(() => toast.error("Could not load active services."));
  }, [open]);

  useEffect(() => {
    if (!selectedService) return;
    if (!allowedMethods.includes(selectedMethod)) {
      setValue("paymentMethod", allowedMethods[0] as "cash" | "upi", {
        shouldValidate: true,
      });
    }
  }, [selectedService, allowedMethods, selectedMethod, setValue]);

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
        toast.error(json.error ?? "Could not save entry.");
        return;
      }
      toast.success("Entry recorded successfully.");
      reset({
        serviceId: "",
        formName: "",
        paymentMethod: "cash",
        amount: undefined,
      });
      setOpen(false);
      onCreated();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className={cn("gap-2 shadow-glow", triggerClassName)}>
          <FiPlusCircle className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Entry</DialogTitle>
          <DialogDescription>
            Record a service collection entry. Date, time, and your account details are logged automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Service category</Label>
            <Controller
              control={control}
              name="serviceId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.serviceName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.serviceId && (
              <p className="text-xs text-danger">{errors.serviceId.message}</p>
            )}
          </div>

          {selectedService && role !== "worker" && (
            <p className="rounded-md bg-white/5 px-3 py-2 text-xs text-muted-foreground">
              {selectedService.serviceType === "shared"
                ? `Shared service — you'll receive ${selectedService.partnerSharePercentage}% of the amount.`
                : "Non-shared service — 100% goes to the shop owner."}
            </p>
          )}

          <div className="space-y-2">
            <Label htmlFor="entry-form-name">Form name (optional)</Label>
            <Input
              id="entry-form-name"
              placeholder="e.g. John Doe - UPSC CSE 2026"
              {...register("formName")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="entry-amount">Amount (₹)</Label>
            <Input
              id="entry-amount"
              type="number"
              step="0.01"
              min={0.01}
              placeholder="0.00"
              {...register("amount")}
            />
            {errors.amount && (
              <p className="text-xs text-danger">{errors.amount.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Payment method</Label>
            <div className="grid grid-cols-2 gap-3">
              {allowedMethods.includes("cash") && (
                <label
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                    selectedMethod === "cash"
                      ? "border-success bg-success/15 text-success"
                      : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <input
                    type="radio"
                    value="cash"
                    {...register("paymentMethod")}
                    className="sr-only"
                  />
                  <FiCreditCard className="h-4 w-4" />
                  Cash
                </label>
              )}
              {allowedMethods.includes("upi") && (
                <label
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                    selectedMethod === "upi"
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <input
                    type="radio"
                    value="upi"
                    {...register("paymentMethod")}
                    className="sr-only"
                  />
                  <FiSmartphone className="h-4 w-4" />
                  UPI
                </label>
              )}
            </div>
            {errors.paymentMethod && (
              <p className="text-xs text-danger">{errors.paymentMethod.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
              Save Entry
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
