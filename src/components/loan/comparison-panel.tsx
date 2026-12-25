"use client";

import { useMemo, useState } from "react";
import { calculateEmi } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

export function ComparisonPanel() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const selectLoan = useLoanStore((s) => s.selectLoan);

  const loan = useMemo(() => loans.find((l) => l.id === selectedLoanId) ?? loans[0], [loans, selectedLoanId]);

  const [rate, setRate] = useState(8.5);
  const [tenure, setTenure] = useState(180);
  const [partPayment, setPartPayment] = useState(100000);

  // Reset the what-if inputs when a different loan is selected (during render, not in an effect).
  const [syncedLoanId, setSyncedLoanId] = useState<string | undefined>(undefined);
  if (loan && loan.id !== syncedLoanId) {
    setSyncedLoanId(loan.id);
    setRate(Math.max(0, loan.annualRate - 1));
    setTenure(loan.tenureMonths);
  }

  const metrics = useMemo(() => {
    if (!loan) return null;
    const currentEmi = calculateEmi(loan.principal, loan.annualRate, loan.tenureMonths);
    const currentInterest = currentEmi * loan.tenureMonths - loan.principal;

    const altEmi = calculateEmi(loan.principal, rate, tenure);
    const altInterest = altEmi * tenure - loan.principal;

    const reducedPrincipal = Math.max(loan.principal - partPayment, 0);
    const withPart = calculateEmi(reducedPrincipal, loan.annualRate, loan.tenureMonths);
    const withPartInterest = withPart * loan.tenureMonths - reducedPrincipal;

    return { currentEmi, currentInterest, altEmi, altInterest, withPart, withPartInterest };
  }, [loan, rate, tenure, partPayment]);

  if (!loan || !metrics) {
    return (
      <div className="card-elevated border-dashed p-6 text-sm text-[var(--foreground-muted)]">
        Add at least one loan to compare scenarios.
      </div>
    );
  }

  const rateSavings = metrics.currentInterest - metrics.altInterest;
  const partSavings = metrics.currentInterest - metrics.withPartInterest;

  return (
    <div className="space-y-5">
      <section className="card-elevated grid gap-4 p-5 md:grid-cols-4">
        <label className="block text-sm font-medium md:col-span-1">
          <span className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Loan</span>
          <select value={loan.id} onChange={(e) => selectLoan(e.target.value)} className="input-base mt-1">
            {loans.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          New rate %
          <input type="number" step="0.05" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="input-base mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          New tenure (months)
          <input type="number" value={tenure} onChange={(e) => setTenure(Number(e.target.value))} className="input-base mt-1.5" />
        </label>
        <label className="block text-sm font-medium">
          Part-payment (₹)
          <input type="number" value={partPayment} onChange={(e) => setPartPayment(Number(e.target.value))} className="input-base mt-1.5" />
        </label>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="card-elevated p-5">
          <span className="chip">Current</span>
          <h3 className="mt-2 text-base font-semibold">As-is</h3>
          <div className="mt-3 space-y-3 text-sm">
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">EMI</p>
              <p className="text-2xl font-semibold">{money(metrics.currentEmi)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">Total interest</p>
              <p className="font-semibold">{money(metrics.currentInterest)}</p>
            </div>
          </div>
        </article>
        <article className={`card-elevated p-5 ${rateSavings > 0 ? "ring-1 ring-[var(--brand)]/40" : ""}`}>
          <span className="chip chip-brand">Rate / tenure</span>
          <h3 className="mt-2 text-base font-semibold">Refinanced scenario</h3>
          <div className="mt-3 space-y-3 text-sm">
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">EMI</p>
              <p className="text-2xl font-semibold">{money(metrics.altEmi)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">Total interest</p>
              <p className="font-semibold">{money(metrics.altInterest)}</p>
            </div>
            <div className={`text-sm font-semibold ${rateSavings > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
              {rateSavings > 0 ? `Save ${money(rateSavings)}` : `Costs ${money(Math.abs(rateSavings))} more`}
            </div>
          </div>
        </article>
        <article className={`card-elevated p-5 ${partSavings > 0 ? "ring-1 ring-emerald-400/40" : ""}`}>
          <span className="chip chip-success">Part-payment</span>
          <h3 className="mt-2 text-base font-semibold">Lump-sum upfront</h3>
          <div className="mt-3 space-y-3 text-sm">
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">EMI</p>
              <p className="text-2xl font-semibold">{money(metrics.withPart)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">Total interest</p>
              <p className="font-semibold">{money(metrics.withPartInterest)}</p>
            </div>
            <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              Save {money(Math.max(0, partSavings))}
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
