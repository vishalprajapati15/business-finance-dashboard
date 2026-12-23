"use client";

import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiPlusCircle, FiLoader, FiCreditCard, FiSmartphone } from "react-icons/fi";
import type { z } from "zod";
import {
  createExpenseSchema,
  EXPENSE_CATEGORIES,
} from "@/lib/validations/expense";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface AddExpenseModalProps {
  onCreated: () => void;
  triggerLabel?: string;
  triggerClassName?: string;
}

export function AddExpenseModal({
  onCreated,
  triggerLabel = "Add Expense",
  triggerClassName,
}: AddExpenseModalProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors },
  } = useForm<
    z.input<typeof createExpenseSchema>,
    unknown,
    z.output<typeof createExpenseSchema>
  >({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      category: "Tea/Food",
      customCategory: "",
      description: "",
      paymentMethod: "cash",
    },
  });

  const selectedCategory = watch("category");
  const selectedMethod = watch("paymentMethod");

  async function onSubmit(data: z.output<typeof createExpenseSchema>) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Could not record expense.");
        return;
      }
      toast.success("Expense recorded successfully.");
      reset({
        category: "Tea/Food",
        customCategory: "",
        description: "",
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
          <DialogTitle>Add Expense</DialogTitle>
          <DialogDescription>
            Record a shop expense. Date, time, and your account details are logged automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Expense category</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.category && (
              <p className="text-xs text-danger">{errors.category.message}</p>
            )}
          </div>

          {selectedCategory === "Other" && (
            <div className="space-y-2">
              <Label htmlFor="customCategory">Expense name</Label>
              <Input
                id="customCategory"
                placeholder="e.g. Printer ink refill, Cleaning supplies"
                {...register("customCategory")}
              />
              {errors.customCategory && (
                <p className="text-xs text-danger">{errors.customCategory.message}</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="expense-amount">Amount (₹)</Label>
            <Input
              id="expense-amount"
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
            </div>
            {errors.paymentMethod && (
              <p className="text-xs text-danger">{errors.paymentMethod.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="expense-description">Description (optional)</Label>
            <Textarea
              id="expense-description"
              rows={2}
              placeholder="Optional note or bill reference..."
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-danger">{errors.description.message}</p>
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
              Save Expense
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
