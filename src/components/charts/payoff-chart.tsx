"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AmortizationEntry } from "@/types/loan";
import { money } from "@/lib/format";

export function PayoffChart({ schedule }: { schedule: AmortizationEntry[] }) {
  const points = schedule
    .filter((entry) => entry.monthIndex % 3 === 0 || entry.monthIndex === 1 || entry.outstandingBalance < 1)
    .map((entry) => ({
      month: entry.monthIndex,
      outstanding: Math.round(entry.outstandingBalance),
      cumulativeInterest: Math.round(entry.cumulativeInterest),
    }));

  return (
    <div className="card-elevated p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Forecast</p>
          <h3 className="mt-1 text-base font-semibold">Loan Payoff Timeline</h3>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--foreground-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--brand)]" /> Outstanding
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--warning)]" /> Cumulative interest
          </span>
        </div>
      </div>
      <div className="mt-3 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="outstandingFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--brand)" stopOpacity={0.55} />
                <stop offset="95%" stopColor="var(--brand)" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="interestFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--warning)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="var(--warning)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="month" tick={{ fill: "var(--foreground-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "var(--foreground-muted)", fontSize: 11 }} axisLine={false} tickLine={false} width={70} tickFormatter={(v) => money(Number(v))} />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--foreground)",
                fontSize: 12,
              }}
              formatter={(value) => money(Number(value ?? 0))}
              labelFormatter={(label) => `Month ${label}`}
            />
            <Area type="monotone" dataKey="outstanding" stroke="var(--brand)" strokeWidth={2} fill="url(#outstandingFill)" />
            <Area type="monotone" dataKey="cumulativeInterest" stroke="var(--warning)" strokeWidth={2} fill="url(#interestFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
