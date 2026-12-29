"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { format } from "date-fns";

const TOOLTIP_STYLE = {
  background: "#0C1530",
  border: "1px solid rgba(122,152,224,0.22)",
  borderRadius: 8,
};

const PIE_COLORS = ["#10B981", "#4576E8", "#38BDF8", "#F59E0B", "#EF4444"];

export interface DailyEntryCollectionPoint {
  date: string;
  totalAmount: number; // paise
  cashAmount: number; // paise
  upiAmount: number; // paise
  count: number;
}

export interface MonthlyEntryTrendPoint {
  month: string;
  label: string;
  totalAmount: number; // paise
  cashAmount: number; // paise
  upiAmount: number; // paise
  count: number;
}

export interface EntryPaymentSplitPoint {
  name: string;
  value: number; // paise
  count: number;
}

export interface EntryServiceBreakdownPoint {
  serviceName: string;
  total: number; // paise
  count: number;
}

function toRupees(paise: number): number {
  return Math.round(paise / 100);
}

export function DailyEntryCollectionChart({ data }: { data: DailyEntryCollectionPoint[] }) {
  const formatted = data.map((d) => ({
    label: format(new Date(d.date + "T00:00:00"), "dd MMM"),
    Cash: toRupees(d.cashAmount),
    UPI: toRupees(d.upiAmount),
    Total: toRupees(d.totalAmount),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(122,152,224,0.12)" vertical={false} />
        <XAxis dataKey="label" stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
        <Bar dataKey="Cash" fill="#10B981" radius={[4, 4, 0, 0]} />
        <Bar dataKey="UPI" fill="#4576E8" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyEntryTrendChart({ data }: { data: MonthlyEntryTrendPoint[] }) {
  const formatted = data.map((d) => ({
    label: d.label,
    Total: toRupees(d.totalAmount),
    Cash: toRupees(d.cashAmount),
    UPI: toRupees(d.upiAmount),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <LineChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(122,152,224,0.12)" vertical={false} />
        <XAxis dataKey="label" stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
        <Line type="monotone" dataKey="Total" stroke="#4576E8" strokeWidth={2.5} dot={{ r: 3, fill: "#4576E8" }} />
        <Line type="monotone" dataKey="Cash" stroke="#10B981" strokeWidth={2} dot={{ r: 2.5, fill: "#10B981" }} />
        <Line type="monotone" dataKey="UPI" stroke="#38BDF8" strokeWidth={2} dot={{ r: 2.5, fill: "#38BDF8" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function EntryPaymentPieChart({ data }: { data: EntryPaymentSplitPoint[] }) {
  const nonZero = data.filter((d) => d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-muted-foreground">
        No entry collection data yet for this period.
      </div>
    );
  }

  const formatted = nonZero.map((d) => ({
    name: d.name,
    value: toRupees(d.value),
    count: d.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <PieChart>
        <Pie
          data={formatted}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={95}
          paddingAngle={3}
        >
          {formatted.map((_, i) => (
            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function EntryServiceBarChart({ data }: { data: EntryServiceBreakdownPoint[] }) {
  if (!data.length) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-muted-foreground">
        No service collection data yet for this period.
      </div>
    );
  }

  const formatted = data.map((d) => ({
    name: d.serviceName.length > 16 ? `${d.serviceName.slice(0, 15)}…` : d.serviceName,
    Amount: toRupees(d.total),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
        <CartesianGrid stroke="rgba(122,152,224,0.12)" vertical={false} />
        <XAxis
          dataKey="name"
          stroke="#96A6C8"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          interval={0}
          angle={-15}
          textAnchor="end"
        />
        <YAxis stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} width={52} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Collection"]}
        />
        <Bar dataKey="Amount" fill="#38BDF8" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}