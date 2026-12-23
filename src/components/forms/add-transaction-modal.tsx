"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  FiPlusCircle,
  FiLoader,
  FiCreditCard,
  FiSmartphone,
  FiRotateCcw,
  FiRepeat,
  FiArrowDownCircle,
} from "react-icons/fi";
import {
  createTransactionSchema,
  calculateTransactionChargeRupees,
  getPayBingoRoundedAmountRupees,
  generateTransactionId,
  type TransactionType,
  type ChargePaymentMethod,
} from "@/lib/validations/transaction";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { CurrentTransactionUser } from "@/types";

interface AddTransactionModalProps {
  currentUser: CurrentTransactionUser | null;
  onCreated: () => void;
  triggerLabel?: string;
  triggerClassName?: string;
}

function formatINR(value: number): string {
  return value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

export function AddTransactionModal({
  currentUser,
  onCreated,
  triggerLabel = "Add Transaction",
  triggerClassName,
}: AddTransactionModalProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TransactionType>("cash_to_upi");
  const [submitting, setSubmitting] = useState(false);

  // Preview metadata regenerated each time the modal opens
  const [previewTxnId, setPreviewTxnId] = useState("");
  const [previewTime, setPreviewTime] = useState("");

  // Form state for Cash to UPI
  const [c2uAmount, setC2uAmount] = useState("");
  const [c2uCharge, setC2uCharge] = useState("");
  const [c2uOverridden, setC2uOverridden] = useState(false);
  const [c2uMethod, setC2uMethod] = useState<ChargePaymentMethod>("cash");

  // Form state for PayBingo
  const [pbTxnId, setPbTxnId] = useState("");
  const [pbAmount, setPbAmount] = useState("");
  const [pbCharge, setPbCharge] = useState("");
  const [pbOverridden, setPbOverridden] = useState(false);
  const [pbMethod, setPbMethod] = useState<ChargePaymentMethod>("cash");

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setPreviewTxnId(generateTransactionId(Date.now()));
      setPreviewTime(formatDateTimeIST(new Date()));
      setErrors({});
    }
  }, [open]);

  const c2uAmountNum = Number(c2uAmount);
  const c2uCalculated = useMemo(() => {
    if (!c2uAmount || !Number.isFinite(c2uAmountNum) || c2uAmountNum <= 0) return 0;
    return calculateTransactionChargeRupees("cash_to_upi", c2uAmountNum);
  }, [c2uAmount, c2uAmountNum]);

  const pbAmountNum = Number(pbAmount);
  const pbCalculated = useMemo(() => {
    if (!pbAmount || !Number.isFinite(pbAmountNum) || pbAmountNum <= 0) return 0;
    return calculateTransactionChargeRupees("paybingo", pbAmountNum);
  }, [pbAmount, pbAmountNum]);

  const pbRounded = useMemo(() => {
    if (!pbAmount || !Number.isFinite(pbAmountNum) || pbAmountNum <= 0) return 0;
    return getPayBingoRoundedAmountRupees(pbAmountNum);
  }, [pbAmount, pbAmountNum]);

  function handleC2uAmountChange(value: string) {
    setC2uAmount(value);
    setErrors((prev) => ({ ...prev, amount: "" }));
    if (!c2uOverridden) {
      const num = Number(value);
      if (!value || !Number.isFinite(num) || num <= 0) {
        setC2uCharge("");
      } else {
        setC2uCharge(String(calculateTransactionChargeRupees("cash_to_upi", num)));
      }
    }
  }

  function handleC2uChargeChange(value: string) {
    setC2uCharge(value);
    setC2uOverridden(true);
    setErrors((prev) => ({ ...prev, charge: "" }));
  }

  function resetC2uCharge() {
    setC2uOverridden(false);
    setC2uCharge(c2uCalculated > 0 ? String(c2uCalculated) : "");
    setErrors((prev) => ({ ...prev, charge: "" }));
  }

  function handlePbAmountChange(value: string) {
    setPbAmount(value);
    setErrors((prev) => ({ ...prev, amount: "" }));
    if (!pbOverridden) {
      const num = Number(value);
      if (!value || !Number.isFinite(num) || num <= 0) {
        setPbCharge("");
      } else {
        setPbCharge(String(calculateTransactionChargeRupees("paybingo", num)));
      }
    }
  }

  function handlePbChargeChange(value: string) {
    setPbCharge(value);
    setPbOverridden(true);
    setErrors((prev) => ({ ...prev, charge: "" }));
  }

  function resetPbCharge() {
    setPbOverridden(false);
    setPbCharge(pbCalculated > 0 ? String(pbCalculated) : "");
    setErrors((prev) => ({ ...prev, charge: "" }));
  }

  function resetForm() {
    setC2uAmount("");
    setC2uCharge("");
    setC2uOverridden(false);
    setC2uMethod("cash");
    setPbTxnId("");
    setPbAmount("");
    setPbCharge("");
    setPbOverridden(false);
    setPbMethod("cash");
    setErrors({});
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const isC2u = activeTab === "cash_to_upi";

    const rawAmount = isC2u ? c2uAmount : pbAmount;
    const rawCharge = isC2u ? c2uCharge : pbCharge;
    const isOverridden = isC2u ? c2uOverridden : pbOverridden;
    const chargeMethod = isC2u ? c2uMethod : pbMethod;

    const payload = {
      transactionType: activeTab,
      amount: rawAmount === "" ? NaN : Number(rawAmount),
      chargeMethod,
      charge: rawCharge === "" ? undefined : Number(rawCharge),
      isChargeOverridden: isOverridden,
      paybingoTransactionId: isC2u ? undefined : pbTxnId.trim(),
    };

    const parsed = createTransactionSchema.safeParse(payload);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      setErrors(fieldErrors);
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form inputs.");
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const contentType = res.headers.get("content-type") ?? "";
      const json = contentType.includes("application/json")
        ? await res.json()
        : { error: `Request failed with status ${res.status}` };
      if (!res.ok) {
        toast.error(json.error ?? "Could not save transaction.");
        return;
      }
      toast.success(
        `${isC2u ? "Cash to UPI" : "PayBingo"} transaction ${json.transaction?.transactionId ?? ""} recorded.`
      );
      resetForm();
      setOpen(false);
      queueMicrotask(() => onCreated());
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New Transaction</DialogTitle>
          <DialogDescription>
            Record a Cash to UPI transfer or PayBingo withdrawal. Charges calculate automatically and are verified on the server.
          </DialogDescription>
        </DialogHeader>

        {/* Auto-populated Session Metadata */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-md border border-border bg-white/5 p-3 text-xs">
          <div>
            <span className="text-muted-foreground">Operator: </span>
            <span className="font-medium text-foreground">
              {currentUser?.name ?? "Loading..."}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground">Username: </span>
            <span className="font-medium text-foreground">
              @{currentUser?.username ?? "—"}
            </span>
          </div>
          <div className="truncate">
            <span className="text-muted-foreground">User ID: </span>
            <span className="font-mono text-[11px] text-foreground">
              {currentUser?.userId ?? "—"}
            </span>
          </div>
          <div className="truncate">
            <span className="text-muted-foreground">Date/Time: </span>
            <span className="text-foreground">{previewTime || "Auto"}</span>
          </div>
          <div className="col-span-2 truncate border-t border-border/60 pt-1.5">
            <span className="text-muted-foreground">Transaction ID (auto): </span>
            <span className="font-mono font-medium text-primary">
              {previewTxnId || "TXN-..."}
            </span>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as TransactionType);
            setErrors({});
          }}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="cash_to_upi" className="flex items-center justify-center gap-2">
              <FiRepeat className="h-4 w-4" />
              Cash to UPI
            </TabsTrigger>
            <TabsTrigger value="paybingo" className="flex items-center justify-center gap-2">
              <FiArrowDownCircle className="h-4 w-4" />
              PayBingo
            </TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <TabsContent value="cash_to_upi" className="mt-0 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="c2u-amount">Amount (₹)</Label>
                <Input
                  id="c2u-amount"
                  type="number"
                  step="0.01"
                  min={0.01}
                  placeholder="Enter cash amount received"
                  value={c2uAmount}
                  onChange={(e) => handleC2uAmountChange(e.target.value)}
                />
                {errors.amount && (
                  <p className="text-xs text-danger">{errors.amount}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Rule: Below ₹5,000 → 2% · ₹5,000 or above → 1.2%
                </p>
              </div>

              <div className="space-y-2">
                <Label>Charge Payment Method</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setC2uMethod("cash")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                      c2uMethod === "cash"
                        ? "border-success bg-success/15 text-success"
                        : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <FiCreditCard className="h-4 w-4" />
                    Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setC2uMethod("upi")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                      c2uMethod === "upi"
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <FiSmartphone className="h-4 w-4" />
                    UPI
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="c2u-charge">Service Charge (₹)</Label>
                  <div className="flex items-center gap-2">
                    {c2uOverridden ? (
                      <Badge variant="warning" className="text-[10px]">
                        Manual override
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">
                        Auto ({c2uAmountNum >= 5000 ? "1.2%" : "2%"})
                      </Badge>
                    )}
                    {c2uOverridden && (
                      <button
                        type="button"
                        onClick={resetC2uCharge}
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                      >
                        <FiRotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <Input
                  id="c2u-charge"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="0.00"
                  value={c2uCharge}
                  onChange={(e) => handleC2uChargeChange(e.target.value)}
                />
                {errors.charge && (
                  <p className="text-xs text-danger">{errors.charge}</p>
                )}
                {c2uAmountNum > 0 && (
                  <div className="flex items-center justify-between rounded-md border border-border/70 bg-white/5 px-3 py-2 text-xs">
                    <span className="text-muted-foreground">
                      Calculated: {formatINR(c2uCalculated)}
                    </span>
                    <span className="font-medium text-foreground">
                      Applied: {formatINR(Number(c2uCharge || 0))} ({c2uMethod.toUpperCase()})
                    </span>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="paybingo" className="mt-0 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pb-txn-id">
                  PayBingo Transaction ID <span className="text-danger">*</span>
                </Label>
                <Input
                  id="pb-txn-id"
                  placeholder="Enter PayBingo reference ID"
                  value={pbTxnId}
                  onChange={(e) => {
                    setPbTxnId(e.target.value);
                    setErrors((prev) => ({ ...prev, paybingoTransactionId: "" }));
                  }}
                />
                {errors.paybingoTransactionId && (
                  <p className="text-xs text-danger">{errors.paybingoTransactionId}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pb-amount">Withdrawal Amount (₹)</Label>
                <Input
                  id="pb-amount"
                  type="number"
                  step="0.01"
                  min={0.01}
                  placeholder="Enter withdrawal amount"
                  value={pbAmount}
                  onChange={(e) => handlePbAmountChange(e.target.value)}
                />
                {errors.amount && (
                  <p className="text-xs text-danger">{errors.amount}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Rule: ≤ ₹1,000 → ₹10 min · &gt; ₹1,000 → round up to next ₹1,000 × 1%
                </p>
              </div>

              <div className="space-y-2">
                <Label>Charge Payment Method</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPbMethod("cash")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                      pbMethod === "cash"
                        ? "border-success bg-success/15 text-success"
                        : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <FiCreditCard className="h-4 w-4" />
                    Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setPbMethod("upi")}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                      pbMethod === "upi"
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-white/5 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <FiSmartphone className="h-4 w-4" />
                    UPI
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="pb-charge">Service Charge (₹)</Label>
                  <div className="flex items-center gap-2">
                    {pbOverridden ? (
                      <Badge variant="warning" className="text-[10px]">
                        Manual override
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px]">
                        Auto-calculated
                      </Badge>
                    )}
                    {pbOverridden && (
                      <button
                        type="button"
                        onClick={resetPbCharge}
                        className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                      >
                        <FiRotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                  </div>
                </div>
                <Input
                  id="pb-charge"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="0.00"
                  value={pbCharge}
                  onChange={(e) => handlePbChargeChange(e.target.value)}
                />
                {errors.charge && (
                  <p className="text-xs text-danger">{errors.charge}</p>
                )}
                {pbAmountNum > 0 && (
                  <div className="space-y-1 rounded-md border border-border/70 bg-white/5 px-3 py-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Withdrawal Amount:</span>
                      <span className="font-medium text-foreground">
                        {formatINR(pbAmountNum)}
                      </span>
                    </div>
                    {pbAmountNum > 1000 && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Rounded Slab:</span>
                        <span className="text-foreground">{formatINR(pbRounded)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t border-border/50 pt-1">
                      <span className="text-muted-foreground">
                        Service Charge ({pbMethod.toUpperCase()}):
                      </span>
                      <span className="font-semibold text-success">
                        {formatINR(Number(pbCharge || 0))}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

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
                Save Transaction
              </Button>
            </div>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
