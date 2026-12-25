"use client";

import { useMemo } from "react";
import Link from "next/link";
import { CheckCircle2, Landmark, Plus, ShieldCheck, TrendingDown, XCircle } from "lucide-react";
import { computeLoan, monthsToYearsLabel } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

export default function ForeclosurePage() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const selectLoan = useLoanStore((s) => s.selectLoan);

  const loan = useMemo(() => loans.find((l) => l.id === selectedLoanId) ?? loans[0], [loans, selectedLoanId]);

  if (!loan) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 border-dashed p-6">
        <Landmark size={24} className="text-[var(--brand)]" />
        <div>
          <h2 className="text-lg font-semibold">No loan yet</h2>
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">Add a loan to check whether closing it early saves money.</p>
        </div>
        <Link href="/add-loan" className="btn-primary">
          <Plus size={15} /> Add loan
        </Link>
      </div>
    );
  }

  const computed = computeLoan(loan);
  const beneficial = computed.closureBeneficial;

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Pay off early</p>
          <h1 className="mt-1 text-2xl font-semibold">Foreclosure check</h1>
          <p className="text-sm text-[var(--foreground-muted)]">See what it costs to close this loan today — and what you save.</p>
        </div>
        <label className="block text-sm font-medium">
          <span className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Loan</span>
          <select value={loan.id} onChange={(e) => selectLoan(e.target.value)} className="input-base mt-1 min-w-56">
            {loans.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className={`chip ${beneficial ? "chip-success" : "chip-warning"}`}>
              {beneficial ? "Closing early saves money" : "Limited benefit right now"}
            </span>
            <p className="mt-3 text-sm text-[var(--foreground-muted)]">Pay today to close</p>
            <p className="text-3xl font-semibold tracking-tight">{money(computed.foreclosureAmount)}</p>
            <p className="mt-1 text-xs text-[var(--foreground-muted)]">
              Outstanding {money(computed.outstandingPrincipal)} + ~${loan.foreclosureChargePct ?? 2}% charges {money(computed.foreclosureCharges)}
            </p>
          </div>
          <span
            className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl ${
              beneficial
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
            }`}
          >
            {beneficial ? <ShieldCheck size={26} /> : <XCircle size={26} />}
          </span>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Outstanding now</p>
          <p className="mt-2 text-xl font-semibold">{money(computed.outstandingPrincipal)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Foreclosure charges</p>
          <p className="mt-2 text-xl font-semibold">{money(computed.foreclosureCharges)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Interest left on schedule</p>
          <p className="mt-2 text-xl font-semibold">{money(computed.forecastInterest)}</p>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Net savings</p>
            <TrendingDown size={14} className="text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-semibold text-emerald-600 dark:text-emerald-400">{money(computed.foreclosureSavings)}</p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card-elevated p-5">
          <h3 className="text-base font-semibold">Continue as scheduled</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between border-b border-[var(--border)] pb-2">
              <span className="text-[var(--foreground-muted)]">EMIs remaining</span>
              <span className="font-semibold">{computed.remainingTenureMonths} ({monthsToYearsLabel(computed.remainingTenureMonths)})</span>
            </li>
            <li className="flex justify-between border-b border-[var(--border)] pb-2">
              <span className="text-[var(--foreground-muted)]">Monthly EMI</span>
              <span className="font-semibold">{money(computed.emi)}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-[var(--foreground-muted)]">Interest still to pay</span>
              <span className="font-semibold">{money(computed.forecastInterest)}</span>
            </li>
          </ul>
        </article>

        <article className="card-elevated p-5">
          <h3 className="text-base font-semibold">Foreclose today</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between border-b border-[var(--border)] pb-2">
              <span className="text-[var(--foreground-muted)]">One-time payment</span>
              <span className="font-semibold">{money(computed.foreclosureAmount)}</span>
            </li>
            <li className="flex justify-between border-b border-[var(--border)] pb-2">
              <span className="text-[var(--foreground-muted)]">Interest avoided</span>
              <span className="font-semibold">{money(computed.forecastInterest)}</span>
            </li>
            <li className="flex justify-between">
              <span className="text-[var(--foreground-muted)]">Net benefit after charges</span>
              <span className={`font-semibold ${beneficial ? "text-emerald-600 dark:text-emerald-400" : ""}`}>
                {money(computed.foreclosureSavings)}
              </span>
            </li>
          </ul>
        </article>
      </section>

      <section className="card-elevated flex items-start gap-3 p-5">
        <CheckCircle2 size={18} className={beneficial ? "mt-0.5 text-emerald-500" : "mt-0.5 text-amber-500"} />
        <p className="text-sm text-[var(--foreground-muted)]">
          {beneficial
            ? `Closing ${loan.name} now avoids ${money(computed.forecastInterest)} of future interest. After ~2% foreclosure charges (${money(computed.foreclosureCharges)}), you come out ahead by ${money(computed.foreclosureSavings)}.`
            : `The interest left (${money(computed.forecastInterest)}) is close to or below the foreclosure charges (${money(computed.foreclosureCharges)}), so closing now offers little benefit. A part-payment may serve you better.`}
        </p>
      </section>
    </div>
  );
}
