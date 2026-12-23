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
  FiRotateCcw,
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
import {
  calculateTransactionChargeRupees,
  updateTransactionSchema,
  type ChargePaymentMethod,
} from "@/lib/validations/transaction";
import { paiseToRupeesDisplay, cn } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { TransactionRow } from "@/types";

interface TransactionDetailsModalProps {
  transaction: TransactionRow | null;
  canEdit?: boolean;
  onClose: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
}

export function TransactionDetailsModal({
  transaction,
  canEdit = false,
  onClose,
  onUpdated,
  onDeleted,
}: TransactionDetailsModalProps) {
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [amount, setAmount] = useState("");
  const [charge, setCharge] = useState("");
  const [isOverridden, setIsOverridden] = useState(false);
  const [chargeMethod, setChargeMethod] = useState<ChargePaymentMethod>("cash");
  const [paybingoTxnId, setPaybingoTxnId] = useState("");

  useEffect(() => {
    if (transaction) {
      setEditing(false);
      setCopied(false);
      setAmount(String(transaction.amount / 100));
      setCharge(String(transaction.charge / 100));
      setIsOverridden(Boolean(transaction.isChargeOverridden));
      setChargeMethod(transaction.chargeMethod);
      setPaybingoTxnId(transaction.paybingoTransactionId ?? "");
    }
  }, [transaction]);

  if (!transaction) return null;

  const isPayBingo = transaction.transactionType === "paybingo";
  const amountNum = Number(amount);
  const calculatedRupees =
    amount && Number.isFinite(amountNum) && amountNum > 0
      ? calculateTransactionChargeRupees(transaction.transactionType, amountNum)
      : 0;

  async function copyTransactionId(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Transaction ID copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy Transaction ID.");
    }
  }

  function handleAmountChange(value: string) {
    setAmount(value);
    if (!isOverridden) {
      const num = Number(value);
      if (!value || !Number.isFinite(num) || num <= 0) {
        setCharge("");
      } else {
        setCharge(
          String(calculateTransactionChargeRupees(transaction!.transactionType, num))
        );
      }
    }
  }

  function handleResetCharge() {
    setIsOverridden(false);
    setCharge(calculatedRupees > 0 ? String(calculatedRupees) : "0");
  }

  async function handleSave() {
    const parsed = updateTransactionSchema.safeParse({
      amount: amount === "" ? undefined : Number(amount),
      chargeMethod,
      charge: charge === "" ? undefined : Number(charge),
      isChargeOverridden: isOverridden,
      paybingoTransactionId: isPayBingo ? paybingoTxnId.trim() : undefined,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check your inputs.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/transactions/${transaction!._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to update transaction.");
        return;
      }
      toast.success("Transaction updated.");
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
      const res = await fetch(`/api/transactions/${transaction!._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to delete transaction.");
        return;
      }
      toast.success("Transaction deleted.");
      onDeleted();
      onClose();
    } catch {
      toast.error("Something went wrong while deleting.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={Boolean(transaction)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>Transaction Details</span>
            <Badge variant={isPayBingo ? "secondary" : "default"}>
              {isPayBingo ? "PayBingo" : "Cash to UPI"}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Recorded on {formatDateTimeIST(transaction.createdAt)} IST
          </DialogDescription>
        </DialogHeader>

        {/* Transaction ID Banner with Copy */}
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Transaction ID
            </p>
            <p className="truncate font-mono text-sm font-semibold text-primary">
              {transaction.transactionId}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyTransactionId(transaction.transactionId)}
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
                <p className="text-xs text-muted-foreground">Transaction Amount</p>
                <p className="mt-0.5 text-lg font-semibold text-foreground">
                  {paiseToRupeesDisplay(transaction.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Service Charge</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <p className="text-lg font-semibold text-success">
                    {paiseToRupeesDisplay(transaction.charge)}
                  </p>
                  {transaction.isChargeOverridden && (
                    <Badge variant="warning" className="text-[10px]">
                      Overridden
                    </Badge>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Auto-Calculated Charge</p>
                <p className="mt-0.5 text-sm font-medium text-foreground">
                  {paiseToRupeesDisplay(transaction.calculatedCharge)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Charge Payment Method</p>
                <div className="mt-1">
                  <Badge
                    variant={
                      transaction.chargeMethod === "cash" ? "success" : "default"
                    }
                    className="gap-1"
                  >
                    {transaction.chargeMethod === "cash" ? (
                      <FiCreditCard className="h-3 w-3" />
                    ) : (
                      <FiSmartphone className="h-3 w-3" />
                    )}
                    {transaction.chargeMethod.toUpperCase()}
                  </Badge>
                </div>
              </div>
              {isPayBingo && (
                <div className="col-span-2 border-t border-border/50 pt-3">
                  <p className="text-xs text-muted-foreground">
                    PayBingo Transaction ID
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-foreground">
                    {transaction.paybingoTransactionId ?? "—"}
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-md border border-border/60 bg-white/5 p-3.5 text-xs">
              <div>
                <p className="text-muted-foreground">Created By</p>
                <p className="mt-0.5 font-medium text-foreground">
                  {transaction.createdByName}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Username</p>
                <p className="mt-0.5 font-medium text-foreground">
                  @{transaction.createdByUsername}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Role</p>
                <p className="mt-0.5 capitalize text-foreground">
                  {transaction.createdByRole}
                </p>
              </div>
              <div className="truncate">
                <p className="text-muted-foreground">User ID</p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-foreground">
                  {transaction.userId}
                </p>
              </div>
            </div>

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
                    <AlertDialogTitle>Delete transaction?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently removes{" "}
                      <span className="font-mono font-medium text-foreground">
                        {transaction.transactionId}
                      </span>
                      . This action cannot be undone.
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
            {isPayBingo && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-pb-id">PayBingo Transaction ID</Label>
                <Input
                  id="edit-pb-id"
                  value={paybingoTxnId}
                  onChange={(e) => setPaybingoTxnId(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="edit-amount">
                {isPayBingo ? "Withdrawal Amount (₹)" : "Amount (₹)"}
              </Label>
              <Input
                id="edit-amount"
                type="number"
                step="0.01"
                min={0.01}
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Charge Payment Method</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChargeMethod("cash")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                    chargeMethod === "cash"
                      ? "border-success bg-success/15 text-success"
                      : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <FiCreditCard className="h-4 w-4" />
                  Cash
                </button>
                <button
                  type="button"
                  onClick={() => setChargeMethod("upi")}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
                    chargeMethod === "upi"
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
              <div className="flex items-center justify-between">
                <Label htmlFor="edit-charge">Service Charge (₹)</Label>
                {isOverridden && (
                  <button
                    type="button"
                    onClick={handleResetCharge}
                    className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                  >
                    <FiRotateCcw className="h-3 w-3" />
                    Reset to ₹{calculatedRupees}
                  </button>
                )}
              </div>
              <Input
                id="edit-charge"
                type="number"
                step="0.01"
                min={0}
                value={charge}
                onChange={(e) => {
                  setCharge(e.target.value);
                  setIsOverridden(true);
                }}
              />
              <p className="text-[11px] text-muted-foreground">
                Auto-calculated for ₹{amount || "0"}: ₹{calculatedRupees}
              </p>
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
