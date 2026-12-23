"use client";

import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { format } from "date-fns";

interface Point {
  date: string; // yyyy-MM-dd
  total: number; // paise
}

export function CollectionLineChart({ data }: { data: Point[] }) {
  const formatted = data.map((d) => ({
    label: format(new Date(d.date + "T00:00:00"), "dd MMM"),
    value: Math.round(d.total / 100),
  }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={48} />
        <Tooltip
          contentStyle={{ background: "#121A2B", border: "1px solid rgba(148,163,184,0.16)", borderRadius: 8 }}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Collection"]}
        />
        <Line type="monotone" dataKey="value" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 3, fill: "#6366F1" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
