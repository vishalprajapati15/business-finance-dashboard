"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  FiCopy,
  FiCheck,
  FiCreditCard,
  FiSmartphone,
  FiEdit2,
  FiTrash2,
  FiLoader,
} from "react-icons/fi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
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
import {
  EXPENSE_CATEGORIES,
  updateExpenseSchema,
  type ExpenseCategory,
  type ExpensePaymentMethod,
} from "@/lib/validations/expense";
import { paiseToRupeesDisplay, cn } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { ExpenseRow } from "@/types";

interface ExpenseDetailsModalProps {
  expense: ExpenseRow | null;
  mode: "owner" | "partner" | "worker";
  onClose: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
}

export function ExpenseDetailsModal({
  expense,
  mode,
  onClose,
  onUpdated,
  onDeleted,
}: ExpenseDetailsModalProps) {
  const canEdit = mode === "owner";
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [category, setCategory] = useState<ExpenseCategory>("Tea/Food");
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<ExpensePaymentMethod>("cash");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (expense) {
      setEditing(false);
      setCopied(false);
      const validCat = (EXPENSE_CATEGORIES as readonly string[]).includes(expense.category)
        ? (expense.category as ExpenseCategory)
        : "Other";
      setCategory(validCat);
      setCustomCategory(expense.category === "Other" ? expense.title : "");
      setAmount(String(expense.amount / 100));
      setPaymentMethod(expense.paymentMethod);
      setDescription(expense.description ?? "");
    }
  }, [expense]);

  if (!expense) return null;

  async function copyId(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Expense ID copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy Expense ID.");
    }
  }

  async function handleSave() {
    const parsed = updateExpenseSchema.safeParse({
      category,
      customCategory: category === "Other" ? customCategory.trim() : "",
      amount: amount === "" ? undefined : Number(amount),
      paymentMethod,
      description: description.trim(),
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check your inputs.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/expenses/${expense!._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to update expense.");
        return;
      }
      toast.success("Expense updated.");
      setEditing(false);
      onUpdated();
      onClose();
    } catch {
      toast.error("Something went wrong while updating.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/expenses/${expense!._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to delete expense.");
        return;
      }
      toast.success("Expense deleted.");
      onDeleted();
      onClose();
    } catch {
      toast.error("Something went wrong while deleting.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={Boolean(expense)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>Expense Details</span>
            <Badge variant="outline">{expense.category}</Badge>
          </DialogTitle>
          <DialogDescription>
            Recorded on {formatDateTimeIST(expense.createdAt)} IST
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Expense ID
            </p>
            <p className="truncate font-mono text-sm font-semibold text-primary">
              {expense._id}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyId(expense._id)}
            className="shrink-0 gap-1.5"
          >
            {copied ? (
              <>
                <FiCheck className="h-3.5 w-3.5 text-success" />
                Copied
              </>
            ) : (
              <>
                <FiCopy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </Button>
        </div>

        {!editing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-md border border-border/70 bg-card/50 p-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Title</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {expense.title}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="mt-0.5 text-lg font-semibold text-danger">
                  {paiseToRupeesDisplay(expense.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Category</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {expense.category}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Payment Method</p>
                <div className="mt-1">
                  <Badge
                    variant={expense.paymentMethod === "cash" ? "success" : "default"}
                    className="gap-1"
                  >
                    {expense.paymentMethod === "cash" ? (
                      <FiCreditCard className="h-3 w-3" />
                    ) : (
                      <FiSmartphone className="h-3 w-3" />
                    )}
                    {expense.paymentMethod.toUpperCase()}
                  </Badge>
                </div>
              </div>
              <div className="col-span-2 border-t border-border/50 pt-3">
                <p className="text-xs text-muted-foreground">Description</p>
                <p className="mt-0.5 text-sm text-foreground">
                  {expense.description || "—"}
                </p>
              </div>
            </div>

            {mode === "owner" && (
              <div className="grid grid-cols-2 gap-3 rounded-md border border-border/60 bg-white/5 p-3.5 text-xs">
                <div>
                  <p className="text-muted-foreground">Created By</p>
                  <p className="mt-0.5 font-medium text-foreground">
                    {expense.createdByName}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Username</p>
                  <p className="mt-0.5 font-medium text-foreground">
                    @{expense.createdByUsername}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Role</p>
                  <p className="mt-0.5 capitalize text-foreground">
                    {expense.createdByRole}
                  </p>
                </div>
                <div className="truncate">
                  <p className="text-muted-foreground">User ID</p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-foreground">
                    {expense.userId}
                  </p>
                </div>
              </div>
            )}

            <div className={cn("flex flex-wrap items-center gap-2 pt-1", canEdit ? "justify-between" : "justify-end")}>
              {canEdit && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={deleting}
                      className="gap-1.5"
                    >
                      <FiTrash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete expense?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes{" "}
                        <span className="font-medium text-foreground">{expense.title}</span>.
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} disabled={deleting}>
                        {deleting && <FiLoader className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                        Confirm Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}

              <div className="flex items-center gap-2">
                {canEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(true)}
                    className="gap-1.5"
                  >
                    <FiEdit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                )}
                <Button type="button" size="sm" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Expense Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as ExpenseCategory)}
              >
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
            </div>

            {category === "Other" && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-expense-custom">Expense Name</Label>
                <Input
                  id="edit-expense-custom"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-expense-amount">Amount (₹)</Label>
              <Input
                id="edit-expense-amount"
                type="number"
                step="0.01"
                min={0.01}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                    paymentMethod === "cash"
                      ? "border-success bg-success/15 text-success"
                      : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FiCreditCard className="h-4 w-4" />
                  Cash
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("upi")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                    paymentMethod === "upi"
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FiSmartphone className="h-4 w-4" />
                  UPI
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-expense-desc">Description (optional)</Label>
              <Textarea
                id="edit-expense-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditing(false)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={handleSave} disabled={saving}>
                {saving && <FiLoader className="h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
