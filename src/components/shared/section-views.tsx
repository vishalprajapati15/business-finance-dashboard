"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { FiCalendar, FiDollarSign, FiTrendingUp } from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EntryListSection } from "@/components/entries/entry-list-section";
import { TransactionListSection } from "@/components/transactions/transaction-list-section";
import { ExpenseListSection } from "@/components/expenses/expense-list-section";
import { paiseToRupeesDisplay as rs } from "@/lib/utils";

type Role = "owner" | "partner" | "worker";
type Type = "entries" | "transactions" | "expenses";
type Block = Record<string, number>;

function describe(type: Type, role: Role, b: Block) {
    if (type === "entries") {
        const share =
            role === "worker" ? "" : ` · Owner ${rs(b.ownerShare)} · Partner ${rs(b.partnerShare)}`;
        return {
            value: rs(b.totalAmount),
            subtitle: `${b.totalEntries} entries · Cash ${rs(b.cashAmount)} · UPI ${rs(b.upiAmount)}${share}`,
        };
    }
    if (type === "transactions") {
        return {
            value: rs(b.totalAmount),
            subtitle: `${b.totalTransactions} txns · Charges ${rs(b.totalCharge)} (Cash ${rs(b.cashCharge)}, UPI ${rs(b.upiCharge)})`,
        };
    }
    return {
        value: rs(b.expenses),
        subtitle: `${b.expenseCount} expenses · Cash ${rs(b.cashExpenses)} · UPI ${rs(b.upiExpenses)} · Net ${rs(b.netCollection)}`,
    };
}

export function CollectionStats({ type, role, refreshKey = 0 }: { type: Type; role: Role; refreshKey?: number }) {
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [range, setRange] = useState<{ from: string; to: string } | null>(null);
    const [data, setData] = useState<{ today: Block; month: Block; custom: Block | null } | null>(null);

    useEffect(() => {
        const qs = range ? `?dateFrom=${range.from}&dateTo=${range.to}` : "";
        fetch(`/api/${type}/summary${qs}`)
            .then(async (r) => {
                const j = await r.json();
                if (!r.ok) throw new Error(j.error ?? "Failed to load summary.");
                setData(j);
            })
            .catch((e) => toast.error(e.message));
    }, [type, range, refreshKey]);

    const label = type === "expenses" ? "Expenses" : "Collection";

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <Input type="date" aria-label="From date" className="w-auto" value={from} onChange={(e) => setFrom(e.target.value)} />
                <span className="text-xs text-muted-foreground">to</span>
                <Input type="date" aria-label="To date" className="w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
                <Button size="sm" variant="secondary" disabled={!from || !to} onClick={() => setRange({ from, to })}>
                    Apply
                </Button>
                {range && (
                    <Button size="sm" variant="ghost" onClick={() => { setRange(null); setFrom(""); setTo(""); }}>
                        Clear
                    </Button>
                )}
            </div>
            {data && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <StatCard index={0} label={`Today's ${label}`} icon={FiCalendar} accent="warning" {...describe(type, role, data.today)} />
                    <StatCard index={1} label={`This Month's ${label}`} icon={FiDollarSign} accent="success" {...describe(type, role, data.month)} />
                    {range && data.custom && (
                        <StatCard index={2} label={`${range.from} to ${range.to}`} icon={FiTrendingUp} accent="primary" {...describe(type, role, data.custom)} />
                    )}
                </div>
            )}
        </div>
    );
}

const LISTS = {
    entries: EntryListSection,
    transactions: TransactionListSection,
    expenses: ExpenseListSection,
};

// Today-only page (pages without charts)
export function TodayView({ role, type }: { role: Role; type: Type }) {
    const [key, setKey] = useState(0);
    const List = LISTS[type];
    return (
        <div className="space-y-6">
            <h1 className="text-xl font-semibold capitalize">My {type}</h1>
            <CollectionStats type={type} role={role} refreshKey={key} />
            <List mode={role} title={`Today's ${type}`} todayOnly viewAllHref={`/${role}/${type}/all`}
                refreshTrigger={key} onDataChanged={() => setKey((k) => k + 1)} />
        </div>
    );
}

// "View All" page: all time, date filter, 20 per page
export function HistoryView({ role }: { role: Role }) {
    const { section } = useParams<{ section: string }>();
    if (!(section in LISTS)) notFound();
    const List = LISTS[section as Type];
    return (
        <div className="space-y-4">
            <Button asChild variant="outline" size="sm">
                <Link href={`/${role}/${section}`}>← Back</Link>
            </Button>
            <List mode={role} title={`All ${section}`} limit={20} />
        </div>
    );
}