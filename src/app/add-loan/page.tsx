import { LoanForm } from "@/components/loan/loan-form";
import { LoanPortfolio } from "@/components/loan/loan-portfolio";

export default function AddLoanPage() {
  return (
    <div className="space-y-5">
      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative">
          <span className="chip chip-brand">New loan</span>
          <h1 className="mt-3 text-2xl font-semibold">Add a loan</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-muted)]">
            Capture loan terms once — we&apos;ll compute EMI, build the full amortization schedule and project payoff in real time.
          </p>
        </div>
      </section>
      <LoanForm />
      <LoanPortfolio />
    </div>
  );
}
