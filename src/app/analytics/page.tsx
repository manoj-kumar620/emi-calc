"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Activity, Lightbulb, ShieldCheck, Plus } from "lucide-react";
import { computeLoan } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { LoanBreakdownChart } from "@/components/charts/loan-breakdown-chart";
import { PayoffChart } from "@/components/charts/payoff-chart";

export default function AnalyticsPage() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const selectLoan = useLoanStore((s) => s.selectLoan);

  const loan = useMemo(() => loans.find((item) => item.id === selectedLoanId) ?? loans[0], [loans, selectedLoanId]);

  if (!loan) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 border-dashed p-6">
        <Activity size={22} className="text-[var(--brand)]" />
        <h2 className="text-lg font-semibold">No analytics yet</h2>
        <p className="text-sm text-[var(--foreground-muted)]">Add a loan to unlock forecasts, health score and foreclosure analysis.</p>
        <Link href="/add-loan" className="btn-primary"><Plus size={15} /> Add loan</Link>
      </div>
    );
  }

  const computed = computeLoan(loan);
  const paidPrincipal = Math.max(loan.principal - computed.outstandingPrincipal, 0);
  const burdenScore = Math.min(Math.round((computed.emi / Math.max(loan.principal / loan.tenureMonths, 1)) * 20), 100);

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Insights</p>
          <h1 className="mt-1 text-2xl font-semibold">Advanced Analytics</h1>
          <p className="text-sm text-[var(--foreground-muted)]">Forecasts, burden score and what-if foreclosure math.</p>
        </div>
        <label className="block text-sm font-medium">
          <span className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Loan</span>
          <select value={loan.id} onChange={(e) => selectLoan(e.target.value)} className="input-base mt-1 min-w-56">
            {loans.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Remaining</p>
          <p className="mt-1 text-xl font-semibold">{money(computed.outstandingPrincipal)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Interest forecast</p>
          <p className="mt-1 text-xl font-semibold">{money(computed.forecastInterest)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Interest saved</p>
          <p className="mt-1 text-xl font-semibold text-emerald-600 dark:text-emerald-400">{money(computed.interestSaved)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Burden score</p>
          <div className="mt-2 flex items-center gap-3">
            <p className="text-xl font-semibold">{burdenScore}/100</p>
            <div className="flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div className="h-2 gradient-brand" style={{ width: `${burdenScore}%` }} />
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <PayoffChart schedule={computed.schedule} />
        <LoanBreakdownChart principal={paidPrincipal} interest={computed.paidInterestTillDate} interestPaid={computed.paidInterestTillDate} interestLeft={computed.forecastInterest} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <ShieldCheck size={15} />
            </span>
            <h3 className="text-base font-semibold">Foreclosure snapshot</h3>
          </div>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-[var(--foreground-muted)]">Foreclosure amount</dt><dd className="font-semibold">{money(computed.foreclosureAmount)}</dd></div>
            <div className="flex justify-between"><dt className="text-[var(--foreground-muted)]">Charges</dt><dd className="font-semibold">{money(computed.foreclosureCharges)}</dd></div>
            <div className="flex justify-between"><dt className="text-[var(--foreground-muted)]">Net savings</dt><dd className="font-semibold">{money(computed.foreclosureSavings)}</dd></div>
          </dl>
          <p className={`mt-4 rounded-xl px-3 py-2 text-xs font-medium ${computed.closureBeneficial ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"}`}>
            {computed.closureBeneficial ? "Early closure looks financially beneficial." : "Sticking to EMI may be better right now."}
          </p>
        </article>

        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              <Lightbulb size={15} />
            </span>
            <h3 className="text-base font-semibold">Health tips</h3>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">Schedule bi-annual lump-sum payments to compound your savings.</li>
            <li className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">Reduce-tenure mode wins when income is stable; reduce-EMI when cashflow is tight.</li>
            <li className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">For floating loans, re-evaluate refinance options around RBI policy windows.</li>
          </ul>
        </article>
      </section>
    </div>
  );
}
