"use client";

import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { money } from "@/lib/format";

export function LoanBreakdownChart({
  principal,
  interest,
  interestPaid,
  interestLeft,
}: {
  principal: number;
  interest: number;
  interestPaid: number;
  interestLeft: number;
}) {
  const data = [
    { name: "Principal", value: Math.max(0, principal), color: "var(--brand)" },
    { name: "Interest", value: Math.max(0, interest), color: "var(--warning)" },
  ];

  const total = data[0].value + data[1].value;

  return (
    <div className="card-elevated p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Composition</p>
          <h3 className="mt-1 text-base font-semibold">Principal vs Interest</h3>
        </div>
        <span className="chip chip-brand">{total > 0 ? `${Math.round((data[1].value / total) * 100)}% interest` : "—"}</span>
      </div>
      <div className="mt-3 h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none">
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--foreground)",
                fontSize: 12,
              }}
              formatter={(value) => money(Number(value ?? 0))}
            />
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              wrapperStyle={{ color: "var(--foreground-muted)", fontSize: 12 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl border border-[var(--border)] p-2">
          <p className="text-[11px] uppercase tracking-wider text-[var(--foreground-muted)]">Interest paid</p>
          <p className="mt-1 text-sm font-semibold">{money(interestPaid)}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] p-2">
          <p className="text-[11px] uppercase tracking-wider text-[var(--foreground-muted)]">Interest left</p>
          <p className="mt-1 text-sm font-semibold text-[var(--warning)]">{money(interestLeft)}</p>
        </div>
      </div>
    </div>
  );
}
