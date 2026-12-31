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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { updateEntrySchema } from "@/lib/validations/entry";
import { paiseToRupeesDisplay, cn } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";
import type { EntryRow, ServiceRow } from "@/types";

interface EntryDetailsModalProps {
  entry: EntryRow | null;
  mode: "owner" | "partner" | "worker";
  services: ServiceRow[];
  onClose: () => void;
  onUpdated: () => void;
  onDeleted: () => void;
}

export function EntryDetailsModal({
  entry,
  mode,
  services,
  onClose,
  onUpdated,
  onDeleted,
}: EntryDetailsModalProps) {
  const canEdit = mode === "owner";
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [serviceId, setServiceId] = useState("");
  const [formName, setFormName] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi">("cash");

  useEffect(() => {
    if (entry) {
      setEditing(false);
      setCopied(false);
      setServiceId(entry.serviceId);
      setFormName(entry.formName ?? "");
      setAmount(String(entry.amount / 100));
      setPaymentMethod(entry.paymentMethod);
    }
  }, [entry]);

  if (!entry) return null;

  const creatorName =
    typeof entry.createdBy === "object" && entry.createdBy
      ? entry.createdBy.name
      : "—";

  const selectedService = services.find((s) => s._id === serviceId);
  const allowedPaymentMethods: ("cash" | "upi")[] = selectedService?.allowedPaymentMethods?.length
    ? selectedService.allowedPaymentMethods
    : ["cash", "upi"];
  const selectableServices = services.filter((s) => s.isActive || s._id === entry.serviceId);

  async function copyId(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Entry ID copied.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy Entry ID.");
    }
  }

  async function handleSave() {
    const parsed = updateEntrySchema.safeParse({
      serviceId: serviceId || undefined,
      formName: formName.trim(),
      amount: amount === "" ? undefined : Number(amount),
      paymentMethod,
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check your inputs.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/entries/${entry!._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to update entry.");
        return;
      }
      toast.success("Entry updated.");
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
      const res = await fetch(`/api/entries/${entry!._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to delete entry.");
        return;
      }
      toast.success("Entry deleted.");
      onDeleted();
      onClose();
    } catch {
      toast.error("Something went wrong while deleting.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={Boolean(entry)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>Entry Details</span>
            <Badge variant={entry.paymentMethod === "cash" ? "success" : "default"} className="uppercase">
              {entry.paymentMethod}
            </Badge>
          </DialogTitle>
          <DialogDescription>
            Recorded on {formatDateTimeIST(entry.createdAt)} IST
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-white/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Entry ID
            </p>
            <p className="truncate font-mono text-sm font-semibold text-primary">
              {entry._id}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copyId(entry._id)}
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
                <p className="text-xs text-muted-foreground">Service</p>
                <p className="mt-0.5 font-semibold text-foreground">
                  {entry.serviceName}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="mt-0.5 text-lg font-semibold text-success">
                  {paiseToRupeesDisplay(entry.amount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Form Name</p>
                <p className="mt-0.5 text-sm font-medium text-foreground">
                  {entry.formName || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Payment Method</p>
                <div className="mt-1">
                  <Badge
                    variant={entry.paymentMethod === "cash" ? "success" : "default"}
                    className="gap-1"
                  >
                    {entry.paymentMethod === "cash" ? (
                      <FiCreditCard className="h-3 w-3" />
                    ) : (
                      <FiSmartphone className="h-3 w-3" />
                    )}
                    {entry.paymentMethod.toUpperCase()}
                  </Badge>
                </div>
              </div>
              {mode !== "worker" && (
                <>
                  <div>
                    <p className="text-xs text-muted-foreground">Partner Share</p>
                    <p className="mt-0.5 text-sm font-medium text-foreground">
                      {paiseToRupeesDisplay(entry.partnerShare ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Owner Share</p>
                    <p className="mt-0.5 text-sm font-medium text-foreground">
                      {paiseToRupeesDisplay(entry.ownerShare ?? 0)}
                    </p>
                  </div>
                </>
              )}
            </div>

            {mode === "owner" && (
              <div className="grid grid-cols-2 gap-3 rounded-md border border-border/60 bg-white/5 p-3.5 text-xs">
                <div>
                  <p className="text-muted-foreground">Created By</p>
                  <p className="mt-0.5 font-medium text-foreground">{creatorName}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Role</p>
                  <p className="mt-0.5 capitalize text-foreground">{entry.createdByRole}</p>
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
                      <AlertDialogTitle>Delete entry?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes the entry for{" "}
                        <span className="font-medium text-foreground">{entry.serviceName}</span>.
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
              <Label>Service</Label>
              <Select value={serviceId} onValueChange={setServiceId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a service" />
                </SelectTrigger>
                <SelectContent>
                  {selectableServices.map((s) => (
                    <SelectItem key={s._id} value={s._id} disabled={!s.isActive}>
                      {s.serviceName}
                      {!s.isActive ? " (Inactive)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-entry-form-name">Form Name (optional)</Label>
              <Input
                id="edit-entry-form-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-entry-amount">Amount (₹)</Label>
              <Input
                id="edit-entry-amount"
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
                  disabled={!allowedPaymentMethods.includes("cash")}
                  onClick={() => setPaymentMethod("cash")}
                  className={cn("flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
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
                  disabled={!allowedPaymentMethods.includes("upi")}
                  onClick={() => setPaymentMethod("upi")}
                  className={cn("flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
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
