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

export interface DailyVolumePoint {
  date: string;
  totalAmount: number; // paise
  cashToUpiAmount: number; // paise
  paybingoAmount: number; // paise
  totalCharge: number; // paise
  count: number;
}

export interface MonthlyTransactionTrendPoint {
  month: string;
  label: string;
  totalAmount: number; // paise
  totalCharge: number; // paise
  cashCharge: number; // paise
  upiCharge: number; // paise
  count: number;
}

export interface TypeDistributionPoint {
  name: string;
  value: number; // paise (amount)
  charge: number; // paise
  count: number;
}

export interface ChargeMethodSplitPoint {
  name: string;
  value: number; // paise (charge)
  count: number;
}

function toRupees(paise: number): number {
  return Math.round((paise / 100) * 100) / 100;
}

export function DailyTransactionVolumeChart({ data }: { data: DailyVolumePoint[] }) {
  const formatted = data.map((d) => ({
    label: format(new Date(d.date + "T00:00:00"), "dd MMM"),
    "Cash to UPI": toRupees(d.cashToUpiAmount),
    PayBingo: toRupees(d.paybingoAmount),
    Charges: toRupees(d.totalCharge),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(122,152,224,0.12)" vertical={false} />
        <XAxis dataKey="label" stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} width={56} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [
            `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
            String(name),
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
        <Bar dataKey="Cash to UPI" fill="#4576E8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="PayBingo" fill="#38BDF8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Charges" fill="#10B981" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyTransactionTrendChart({
  data,
}: {
  data: MonthlyTransactionTrendPoint[];
}) {
  const formatted = data.map((d) => ({
    label: d.label,
    "Total Charges": toRupees(d.totalCharge),
    "Cash Charges": toRupees(d.cashCharge),
    "UPI Charges": toRupees(d.upiCharge),
  }));

  return (
    <ResponsiveContainer width="100%" height={270}>
      <LineChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(122,152,224,0.12)" vertical={false} />
        <XAxis dataKey="label" stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#96A6C8" fontSize={12} tickLine={false} axisLine={false} width={56} />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name) => [
            `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
            String(name),
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
        <Line
          type="monotone"
          dataKey="Total Charges"
          stroke="#4576E8"
          strokeWidth={2.5}
          dot={{ r: 3, fill: "#4576E8" }}
        />
        <Line
          type="monotone"
          dataKey="Cash Charges"
          stroke="#10B981"
          strokeWidth={2}
          dot={{ r: 2.5, fill: "#10B981" }}
        />
        <Line
          type="monotone"
          dataKey="UPI Charges"
          stroke="#38BDF8"
          strokeWidth={2}
          dot={{ r: 2.5, fill: "#38BDF8" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function TransactionTypePieChart({ data }: { data: TypeDistributionPoint[] }) {
  const nonZero = data.filter((d) => d.count > 0 || d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-muted-foreground">
        No transactions yet for this period.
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
          innerRadius={58}
          outerRadius={92}
          paddingAngle={4}
        >
          {formatted.map((entry) => (
            <Cell
              key={entry.name}
              fill={entry.name === "Cash to UPI" ? "#4576E8" : "#38BDF8"}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name, item) => {
            const count = (item?.payload as { count?: number } | undefined)?.count ?? 0;
            return [
              `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })} (${count} txn)`,
              String(name),
            ];
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ChargeMethodPieChart({ data }: { data: ChargeMethodSplitPoint[] }) {
  const nonZero = data.filter((d) => d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="flex h-[270px] items-center justify-center text-sm text-muted-foreground">
        No service charges collected for this period.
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
          innerRadius={58}
          outerRadius={92}
          paddingAngle={4}
        >
          {formatted.map((entry) => (
            <Cell
              key={entry.name}
              fill={entry.name === "Cash" ? "#10B981" : "#4576E8"}
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value, name, item) => {
            const count = (item?.payload as { count?: number } | undefined)?.count ?? 0;
            return [
              `₹${Number(value ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })} (${count} txn)`,
              String(name),
            ];
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#96A6C8" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}