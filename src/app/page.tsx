"use client";

import Link from "next/link";
import { ArrowRight, Banknote, CalendarClock, PiggyBank, Sparkles, TrendingDown, Wallet } from "lucide-react";
import { computeLoan, getLoanAlerts, monthsToYearsLabel } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { LoanBreakdownChart } from "@/components/charts/loan-breakdown-chart";
import { PayoffChart } from "@/components/charts/payoff-chart";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tone?: "brand" | "warning" | "success" | "danger";
}

function StatCard({ label, value, hint, icon: Icon, tone = "brand" }: StatCardProps) {
  const toneClass = {
    brand: "bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]",
    warning: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    danger: "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  }[tone];

  return (
    <div className="card-elevated p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--foreground-muted)]">{label}</p>
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${toneClass}`}>
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--foreground-muted)]">{hint}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const seedDemoData = useLoanStore((s) => s.seedDemoData);
  const selectLoan = useLoanStore((s) => s.selectLoan);

  const computations = loans.map((loan) => ({ loan, computed: computeLoan(loan) }));
  const active = computations.find((item) => item.loan.id === selectedLoanId) ?? computations[0];

  const totalOutstanding = computations.reduce((sum, item) => sum + item.computed.outstandingPrincipal, 0);
  const totalMonthlyBurden = computations.reduce((sum, item) => sum + item.computed.emi, 0);
  const totalPaid = computations.reduce((sum, item) => sum + item.computed.totalPaid, 0);
  const totalInterestForecast = computations.reduce((sum, item) => sum + item.computed.totalInterest, 0);

  if (loans.length === 0) {
    return (
      <div className="space-y-5">
        <section className="card-elevated relative overflow-hidden p-6 md:p-8">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[var(--brand-soft)] blur-2xl" />
          <div className="relative grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
            <div>
              <span className="chip chip-brand">Get started</span>
              <h2 className="mt-3 text-2xl font-semibold md:text-3xl">Plan, track and outsmart your loan interest.</h2>
              <p className="mt-2 max-w-xl text-sm text-[var(--foreground-muted)]">
                Add your first loan and we&apos;ll instantly show you EMI, full amortization, part-payment what-ifs and a payoff timeline.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/add-loan" className="btn-primary">
                  <Wallet size={16} /> Create your first loan
                </Link>
                <button onClick={seedDemoData} className="btn-secondary">
                  <Sparkles size={15} /> Try sample data
                </button>
              </div>
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Quick preview</p>
              <p className="mt-2 text-3xl font-semibold">{money(45000)}</p>
              <p className="mt-1 text-xs text-[var(--foreground-muted)]">Sample monthly EMI for ₹45L @ 8.6% / 20 yrs</p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                <div className="h-full w-2/3 gradient-brand" />
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Overview</p>
          <h2 className="mt-1 text-2xl font-semibold">Hi! Here&apos;s your portfolio snapshot.</h2>
        </div>
        <Link href="/add-loan" className="btn-primary md:hidden">
          <Wallet size={16} /> Add Loan
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Outstanding" value={money(totalOutstanding)} hint={`Across ${loans.length} loan${loans.length > 1 ? "s" : ""}`} icon={Banknote} tone="brand" />
        <StatCard label="Monthly EMI" value={money(totalMonthlyBurden)} hint="Combined burden" icon={CalendarClock} tone="warning" />
        <StatCard label="Paid till date" value={money(totalPaid)} hint="Principal + interest" icon={PiggyBank} tone="success" />
        <StatCard label="Lifetime interest" value={money(totalInterestForecast)} hint="Forecast on schedule" icon={TrendingDown} tone="danger" />
      </section>

      {active && (
        <>
          <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <PayoffChart schedule={active.computed.schedule} />
            <LoanBreakdownChart principal={active.loan.principal} interest={active.computed.totalInterest} interestPaid={active.computed.paidInterestTillDate} interestLeft={active.computed.forecastInterest} />
          </section>

          <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Current outstanding" value={money(active.computed.outstandingPrincipal)} hint={active.loan.name} icon={Banknote} />
            <StatCard label="Interest paid" value={money(active.computed.paidInterestTillDate)} hint="Cumulative" icon={TrendingDown} tone="danger" />
            <StatCard label="Tenure left" value={monthsToYearsLabel(active.computed.remainingTenureMonths)} hint="At current pace" icon={CalendarClock} tone="warning" />
            <StatCard
              label="Next EMI"
              value={money(active.computed.nextEmiAmount ?? 0)}
              hint={active.computed.nextEmiDate ?? "All cleared"}
              icon={CalendarClock}
              tone="success"
            />
          </section>

          <section className="card-elevated p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                  <Sparkles size={15} />
                </span>
                <h3 className="text-base font-semibold">Smart recommendations</h3>
              </div>
              <span className="chip chip-warning">AI-assisted</span>
            </div>
            <ul className="mt-4 grid gap-2 md:grid-cols-2">
              {getLoanAlerts(active.loan).map((alert, idx) => (
                <li key={idx} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm">{alert}</li>
              ))}
              <li className="rounded-xl border border-[var(--brand-soft)] bg-[var(--brand-soft)] px-3 py-2 text-sm text-[var(--brand-strong)] dark:text-[var(--brand)]">
                A 3-5% annual part-payment can shave years off your tenure.
              </li>
            </ul>
          </section>

          <section className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">All loans</h3>
              <Link href="/analytics" className="inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-strong)] hover:text-[var(--brand)] dark:text-[var(--brand)]">
                Full analytics <ArrowRight size={14} />
              </Link>
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {computations.map(({ loan, computed }) => {
                const isActive = loan.id === active.loan.id;
                return (
                  <button
                    key={loan.id}
                    onClick={() => selectLoan(loan.id)}
                    className={`group flex items-center justify-between rounded-xl border px-3 py-3 text-left transition ${
                      isActive
                        ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]"
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{loan.name}</p>
                      <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">
                        {loan.loanType} · {loan.interestKind} · {loan.annualRate}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{money(computed.outstandingPrincipal)}</p>
                      <p className="text-xs text-[var(--foreground-muted)]">EMI {money(computed.emi)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
