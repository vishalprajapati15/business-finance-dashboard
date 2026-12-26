"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FiList, FiRepeat, FiTrendingDown } from "react-icons/fi";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { EntryForm } from "@/components/forms/entry-form";
import { TransactionForm } from "@/components/forms/transaction-form";
import { ExpenseForm } from "@/components/forms/expense-form";
import { cn } from "@/lib/utils";
import type { CurrentTransactionUser } from "@/types";

type CreationMode = "entry" | "transaction" | "expense";

const MODE_OPTIONS: {
  value: CreationMode;
  label: string;
  description: string;
  icon: typeof FiList;
}[] = [
    {
      value: "entry",
      label: "New Entry",
      description: "Record a service collection entry",
      icon: FiList,
    },
    {
      value: "transaction",
      label: "New Transaction",
      description: "Cash to UPI or PayBingo withdrawal",
      icon: FiRepeat,
    },
    {
      value: "expense",
      label: "New Expense",
      description: "Record a shop expense",
      icon: FiTrendingDown,
    },
  ];

export function UnifiedNewEntry({ role }: { role: "partner" | "worker" }) {
  const router = useRouter();
  const [mode, setMode] = useState<CreationMode>("entry");
  const [currentUser, setCurrentUser] = useState<CurrentTransactionUser | null>(
    null
  );

  useEffect(() => {
    if (mode !== "transaction" || currentUser) return;
    fetch("/api/transactions/summary")
      .then(async (r) => {
        if (!r.ok) return null;
        return r.json();
      })
      .then((j) => {
        if (j?.currentUser) {
          setCurrentUser(j.currentUser);
        }
      })
      .catch(() => {
        // Fallback silently; server always populates operator metadata on POST
      });
  }, [mode, currentUser]);

  const basePath = role === "partner" ? "/partner" : "/worker";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">
          {mode === "entry"
            ? "Create New Entry"
            : mode === "transaction"
              ? "Create New Transaction"
              : "Create New Expense"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === "entry"
            ? role === "worker"
              ? "100% of the amount goes to the shop owner's collection."
              : "Revenue shares are calculated automatically and cannot be edited."
            : mode === "transaction"
              ? "Record a Cash to UPI transfer or PayBingo withdrawal. All charges go to the owner's share."
              : "Log a shop expense. Date, time, and your account details are recorded automatically."}
        </p>
      </div>

      {/* Radio button selector */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            What would you like to create?
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            role="radiogroup"
            aria-label="Select item to create"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            {MODE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = mode === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    "flex cursor-pointer flex-col gap-1 rounded-lg border p-3 transition-colors",
                    selected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-white/5 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="new-entry-mode"
                      value={option.value}
                      checked={selected}
                      onChange={() => setMode(option.value)}
                      className="h-4 w-4 accent-primary"
                    />
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        selected ? "text-primary" : "text-muted-foreground"
                      )}
                    />
                    <span className="text-sm font-medium">{option.label}</span>
                  </div>
                  <span className="pl-6 text-[11px] text-muted-foreground">
                    {option.description}
                  </span>
                </label>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Related Form */}
      {mode === "entry" && (
        <Card>
          <CardHeader>
            <CardTitle>New Entry Details</CardTitle>
            <CardDescription>
              Pick a service, select payment method, add an optional form name, and enter the amount.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EntryForm
              role={role}
              onCreated={() => { }}
            />
          </CardContent>
        </Card>
      )}

      {mode === "transaction" && (
        <Card>
          <CardHeader>
            <CardTitle>New Transaction Details</CardTitle>
            <CardDescription>
              Charges calculate automatically and are verified on the server.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TransactionForm
              currentUser={currentUser}
              onCreated={() => router.push(`${basePath}/transactions`)}
            />
          </CardContent>
        </Card>
      )}

      {mode === "expense" && (
        <Card>
          <CardHeader>
            <CardTitle>New Expense Details</CardTitle>
            <CardDescription>
              Select category, amount, payment method, and optional note.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ExpenseForm
              onCreated={() => router.push(`${basePath}/expenses`)}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
