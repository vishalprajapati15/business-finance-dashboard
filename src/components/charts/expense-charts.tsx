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
  background: "#151F30",
  border: "1px solid #3B4C6B",
  borderRadius: 8,
};

const PIE_COLORS = ["#10B981", "#22D3EE", "#8B5CF6", "#FB923C", "#F87171"];

export interface DailyComparisonPoint {
  date: string;
  revenue: number; // paise
  expenses: number; // paise
  netCollection: number; // paise
}

export interface MonthlyTrendPoint {
  month: string;
  label: string;
  expenses: number; // paise
  cashExpenses: number; // paise
  upiExpenses: number; // paise
}

export interface PaymentSplitPoint {
  name: string;
  value: number; // paise
  count: number;
}

export interface CategoryBreakdownPoint {
  category: string;
  total: number; // paise
  count: number;
}

function toRupees(paise: number): number {
  return Math.round(paise / 100);
}

export function DailyRevenueExpenseChart({
  data,
}: {
  data: DailyComparisonPoint[];
}) {
  const formatted = data.map((d, idx) => ({
    label:
      idx === data.length - 1
        ? "Today"
        : format(new Date(d.date + "T00:00:00"), "dd/MM"),
    Revenue: toRupees(d.revenue),
    Expenses: toRupees(d.expenses),
    isToday: idx === data.length - 1,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart
        data={formatted}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        barGap={4}
      >
        <CartesianGrid stroke="#26334A" vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          stroke="#94A3B8"
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: "#26334A" }}
        />
        <YAxis
          stroke="#94A3B8"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#EDF0FF" }}
          formatter={(value, name) => [
            `₹${Number(value ?? 0).toLocaleString("en-IN")}`,
            String(name),
          ]}
        />
        <Bar dataKey="Revenue" radius={[4, 4, 0, 0]} maxBarSize={22}>
          {formatted.map((entry, idx) => (
            <Cell
              key={`rev-${idx}`}
              fill={entry.isToday ? "#22D3EE" : "#10B981"}
            />
          ))}
        </Bar>
        <Bar
          dataKey="Expenses"
          fill="#F87171"
          radius={[4, 4, 0, 0]}
          maxBarSize={16}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyExpenseTrendChart({
  data,
}: {
  data: MonthlyTrendPoint[];
}) {
  const formatted = data.map((d) => ({
    label: d.label,
    Expenses: toRupees(d.expenses),
    Cash: toRupees(d.cashExpenses),
    UPI: toRupees(d.upiExpenses),
  }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart
        data={formatted}
        margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
      >
        <CartesianGrid stroke="#26334A" vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          stroke="#94A3B8"
          fontSize={11}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="#94A3B8"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#EDF0FF" }}
          formatter={(value, name) => [
            `₹${Number(value ?? 0).toLocaleString("en-IN")}`,
            String(name),
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#94A3B8" }} />
        <Line
          type="monotone"
          dataKey="Expenses"
          stroke="#F87171"
          strokeWidth={2.5}
          dot={{ r: 3, fill: "#F87171" }}
        />
        <Line
          type="monotone"
          dataKey="Cash"
          stroke="#10B981"
          strokeWidth={2}
          dot={{ r: 2.5, fill: "#10B981" }}
        />
        <Line
          type="monotone"
          dataKey="UPI"
          stroke="#22D3EE"
          strokeWidth={2}
          dot={{ r: 2.5, fill: "#22D3EE" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function ExpensePaymentPieChart({
  data,
}: {
  data: PaymentSplitPoint[];
}) {
  const nonZero = data.filter((d) => d.value > 0);
  if (nonZero.length === 0) {
    return (
      <div className="flex h-[240px] items-center justify-center text-sm text-muted-foreground">
        No expense data yet for this period.
      </div>
    );
  }

  const formatted = nonZero.map((d) => ({
    name: d.name,
    value: toRupees(d.value),
    count: d.count,
  }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={formatted}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={56}
          outerRadius={88}
          paddingAngle={4}
        >
          {formatted.map((entry, idx) => (
            <Cell
              key={entry.name}
              fill={
                entry.name === "Cash"
                  ? "#10B981"
                  : entry.name === "UPI"
                    ? "#22D3EE"
                    : PIE_COLORS[idx % PIE_COLORS.length]
              }
            />
          ))}
        </Pie>
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          labelStyle={{ color: "#EDF0FF" }}
          formatter={(value, name) => [
            `₹${Number(value ?? 0).toLocaleString("en-IN")}`,
            String(name),
          ]}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: "#94A3B8" }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function ExpenseCategoryBarChart({
  data,
}: {
  data: CategoryBreakdownPoint[];
}) {
  const barColors = [
    "bg-[#F87171]",
    "bg-[#FB923C]",
    "bg-[#8B5CF6]",
    "bg-[#22D3EE]",
    "bg-[#10B981]",
  ];

  if (data.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
        No categorized expenses yet for this period.
      </div>
    );
  }

  const totalPaise = data.reduce((sum, item) => sum + item.total, 0) || 1;
  const sorted = [...data].sort((a, b) => b.total - a.total);

  return (
    <div className="flex flex-col gap-3.5 py-2">
      {sorted.map((item, idx) => {
        const pct = Math.max(
          2,
          Math.round((item.total / totalPaise) * 100)
        );
        return (
          <div key={item.category} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                {item.category}
              </span>
              <span className="font-mono text-foreground tabular-nums">
                ₹{(item.total / 100).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-background/80">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColors[idx % barColors.length]}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}