"use client";

import Link from "next/link";
import { ArrowUpRight, Pencil, Trash2 } from "lucide-react";
import { computeLoan } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

export function LoanPortfolio() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const selectLoan = useLoanStore((s) => s.selectLoan);
  const removeLoan = useLoanStore((s) => s.removeLoan);
  const hasHydrated = useLoanStore((s) => s.hasHydrated);

  if (!hasHydrated) {
    return null;
  }

  if (loans.length === 0) {
    return (
      <section className="card-elevated flex items-center gap-3 border-dashed p-5 text-sm text-[var(--foreground-muted)]">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--foreground-muted)]">+</span>
        No saved loans yet. Add one above and it is saved to your account.
      </section>
    );
  }

  return (
    <section className="card-elevated p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold">Saved loans</h3>
          <p className="text-xs text-[var(--foreground-muted)]">Tap a card to focus calculations on it.</p>
        </div>
        <span className="chip chip-brand">{loans.length} active</span>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {loans.map((loan) => {
          const computed = computeLoan(loan);
          const active = selectedLoanId === loan.id;
          return (
            <article
              key={loan.id}
              className={`group rounded-2xl border p-4 transition ${
                active
                  ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button type="button" onClick={() => selectLoan(loan.id)} className="text-left">
                  <p className="font-semibold leading-tight">{loan.name}</p>
                  <p className="mt-0.5 text-xs uppercase tracking-wider text-[var(--foreground-muted)]">
                    {loan.loanType} · {loan.interestKind} · {loan.annualRate}%
                  </p>
                </button>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/loan/${loan.id}/edit`}
                    className="rounded-lg p-1.5 text-[var(--foreground-muted)] transition hover:bg-[var(--brand-soft)] hover:text-[var(--brand-strong)] dark:hover:text-[var(--brand)]"
                    aria-label="Edit loan"
                  >
                    <Pencil size={15} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeLoan(loan.id)}
                    className="rounded-lg p-1.5 text-[var(--foreground-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    aria-label="Delete loan"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-xs text-[var(--foreground-muted)]">EMI</p>
                  <p className="font-semibold">{money(computed.emi)}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--foreground-muted)]">Outstanding</p>
                  <p className="font-semibold">{money(computed.outstandingPrincipal)}</p>
                </div>
              </div>
              <Link
                href={`/loan/${loan.id}`}
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-strong)] hover:text-[var(--brand)] dark:text-[var(--brand)]"
              >
                Open details <ArrowUpRight size={14} />
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
