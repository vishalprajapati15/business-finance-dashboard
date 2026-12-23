"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiLoader } from "react-icons/fi";
import type { z } from "zod";
import { serviceSchema } from "@/lib/validations/service";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ServiceRow } from "@/types";

interface ServiceFormProps {
  initial?: ServiceRow;
  onSuccess: () => void;
  onCancel?: () => void;
}

export function ServiceForm({
  initial,
  onSuccess,
  onCancel,
}: ServiceFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<
    z.input<typeof serviceSchema>,
    unknown,
    z.output<typeof serviceSchema>
  >({
    resolver: zodResolver(serviceSchema),
    defaultValues: initial
      ? {
          serviceName: initial.serviceName,
          serviceType: initial.serviceType,
          partnerSharePercentage: initial.partnerSharePercentage,
          description: initial.description ?? "",
          allowedPaymentMethods: initial.allowedPaymentMethods?.length
            ? initial.allowedPaymentMethods
            : ["cash", "upi"],
          isActive: initial.isActive,
        }
      : {
          serviceName: "",
          serviceType: "shared",
          partnerSharePercentage: 50,
          description: "",
          allowedPaymentMethods: ["cash", "upi"],
          isActive: true,
        },
  });

  const serviceType = watch("serviceType");
  const rawPct = Number(watch("partnerSharePercentage") ?? 0);
  const safePct = Number.isFinite(rawPct)
    ? Math.min(100, Math.max(0, rawPct))
    : 0;
  const examplePartner = Math.round((1000 * safePct) / 100);
  const exampleOwner = 1000 - examplePartner;
  const allowedPaymentMethods = watch("allowedPaymentMethods") ?? [];

  function togglePaymentMethod(method: "cash" | "upi", checked: boolean) {
    const next = checked
      ? Array.from(new Set([...allowedPaymentMethods, method]))
      : allowedPaymentMethods.filter((item) => item !== method);
    setValue("allowedPaymentMethods", next, { shouldValidate: true });
  }

  async function onSubmit(data: z.output<typeof serviceSchema>) {
    setSubmitting(true);
    try {
      const url = initial ? `/api/services/${initial._id}` : "/api/services";
      const method = initial ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Something went wrong.");
        return;
      }
      toast.success(initial ? "Service updated." : "Service created.");
      onSuccess();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="serviceName">Service Name</Label>
        <Input
          id="serviceName"
          placeholder="e.g. Income / Caste Certificate"
          {...register("serviceName")}
        />
        {errors.serviceName && (
          <p className="text-xs text-danger">{errors.serviceName.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={2}
          placeholder="Short notes about this service"
          {...register("description")}
        />
      </div>

      {/* Shared vs Non-Shared Radio Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label
          className={cn(
            "flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors",
            serviceType === "shared"
              ? "border-primary bg-primary/10"
              : "border-border bg-background/50 hover:border-border/80"
          )}
        >
          <input
            type="radio"
            value="shared"
            checked={serviceType === "shared"}
            onChange={() =>
              setValue("serviceType", "shared", { shouldValidate: true })
            }
            className="h-4 w-4 accent-[#22D3EE]"
          />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Shared Service
            </span>
            <span className="text-xs text-muted-foreground">
              Split with Partner
            </span>
          </div>
        </label>

        <label
          className={cn(
            "flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors",
            serviceType === "non-shared"
              ? "border-primary bg-primary/10"
              : "border-border bg-background/50 hover:border-border/80"
          )}
        >
          <input
            type="radio"
            value="non-shared"
            checked={serviceType === "non-shared"}
            onChange={() =>
              setValue("serviceType", "non-shared", { shouldValidate: true })
            }
            className="h-4 w-4 accent-[#22D3EE]"
          />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Non-Shared
            </span>
            <span className="text-xs text-muted-foreground">100% to Owner</span>
          </div>
        </label>
      </div>

      {/* Partner Share % (Hidden when Non-Shared) */}
      {serviceType === "shared" && (
        <div className="space-y-1.5">
          <Label htmlFor="partnerSharePercentage">
            Partner Share Percentage (%)
          </Label>
          <Input
            id="partnerSharePercentage"
            type="number"
            min={0}
            max={100}
            className="font-mono tabular-nums"
            {...register("partnerSharePercentage")}
          />
          <p className="text-xs text-secondary">
            For ₹1,000 Partner entry: Partner ₹
            {examplePartner.toLocaleString("en-IN")} · Owner ₹
            {exampleOwner.toLocaleString("en-IN")} (Worker entries always 100%
            Owner).
          </p>
        </div>
      )}

      {/* Allowed Payment Methods */}
      <div className="space-y-2">
        <Label>Allowed Payment Methods</Label>
        <div className="flex flex-wrap items-center gap-6">
          {(["cash", "upi"] as const).map((method) => (
            <label
              key={method}
              className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground"
            >
              <Checkbox
                checked={allowedPaymentMethods.includes(method)}
                onCheckedChange={(checked) =>
                  togglePaymentMethod(method, checked === true)
                }
              />
              <span>{method === "upi" ? "UPI" : "Cash"}</span>
            </label>
          ))}
        </div>
        {errors.allowedPaymentMethods && (
          <p className="text-xs text-danger">
            {errors.allowedPaymentMethods.message}
          </p>
        )}
      </div>

      {/* Modal Footer */}
      <footer className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
          {initial ? "Save Changes" : "Save Service"}
        </Button>
      </footer>
    </form>
  );
}