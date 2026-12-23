"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

interface Point {
  label: string;
  total: number; // paise
}

export function RevenueBarChart({ data, color = "#06B6D4" }: { data: Point[]; color?: string }) {
  const formatted = data.map((d) => ({ label: d.label, value: Math.round(d.total / 100) }));

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={formatted} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
        <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
        <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} width={48} />
        <Tooltip
          contentStyle={{ background: "#121A2B", border: "1px solid rgba(148,163,184,0.16)", borderRadius: 8 }}
          labelStyle={{ color: "#F8FAFC" }}
          formatter={(value) => [`₹${Number(value ?? 0).toLocaleString("en-IN")}`, "Revenue"]}
        />
        <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
