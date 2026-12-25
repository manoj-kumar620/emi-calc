"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Banknote, CalendarClock, Pencil, Percent, TrendingDown } from "lucide-react";
import { computeLoan, monthsToYearsLabel } from "@/lib/loan-engine";
import { money, pct } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { AmortizationTable } from "@/components/loan/amortization-table";
import { LoanEvents } from "@/components/loan/loan-events";
import { LoanBreakdownChart } from "@/components/charts/loan-breakdown-chart";
import { PayoffChart } from "@/components/charts/payoff-chart";

export default function LoanDetailsPage() {
  const params = useParams<{ id: string }>();
  const loans = useLoanStore((s) => s.loans);
  const hasHydrated = useLoanStore((s) => s.hasHydrated);

  const loan = useMemo(() => loans.find((item) => item.id === params.id), [loans, params.id]);

  if (!loan && !hasHydrated) {
    return null;
  }

  if (!loan) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 border-dashed p-6">
        <h2 className="text-lg font-semibold">Loan not found</h2>
        <p className="text-sm text-[var(--foreground-muted)]">It may have been deleted.</p>
        <Link href="/add-loan" className="btn-primary"><ArrowLeft size={15} /> Back to loans</Link>
      </div>
    );
  }

  const computed = computeLoan(loan);

  return (
    <div className="space-y-5">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-[var(--foreground-muted)] hover:text-[var(--foreground)]">
        <ArrowLeft size={14} /> Back to dashboard
      </Link>

      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <span className="chip chip-brand">{loan.loanType}</span>
            <h1 className="mt-3 text-2xl font-semibold">{loan.name}</h1>
            <p className="mt-1 text-sm text-[var(--foreground-muted)]">
              {loan.interestKind} rate · {pct(loan.annualRate)} · started {loan.startDate}
            </p>
          </div>
          <Link href={`/loan/${loan.id}/edit`} className="btn-ghost shrink-0">
            <Pencil size={15} /> Edit
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-elevated p-4">
          <div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Principal</p><Banknote size={14} className="text-[var(--brand)]" /></div>
          <p className="mt-2 text-xl font-semibold">{money(loan.principal)}</p>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">EMI</p><CalendarClock size={14} className="text-amber-500" /></div>
          <p className="mt-2 text-xl font-semibold">{money(computed.emi)}</p>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Tenure left</p><Percent size={14} className="text-violet-500" /></div>
          <p className="mt-2 text-xl font-semibold">{monthsToYearsLabel(computed.remainingTenureMonths)}</p>
        </div>
        <div className="card-elevated p-4">
          <div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Outstanding</p><TrendingDown size={14} className="text-rose-500" /></div>
          <p className="mt-2 text-xl font-semibold">{money(computed.outstandingPrincipal)}</p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <PayoffChart schedule={computed.schedule} />
        <LoanBreakdownChart principal={loan.principal} interest={computed.totalInterest} interestPaid={computed.paidInterestTillDate} interestLeft={computed.forecastInterest} />
      </section>

      <LoanEvents loan={loan} />

      <AmortizationTable schedule={computed.schedule} loanId={loan.id} />
    </div>
  );
}
