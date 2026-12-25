"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useLoanStore } from "@/store/loan-store";
import { LoanForm } from "@/components/loan/loan-form";

export default function EditLoanPage() {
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

  return (
    <div className="space-y-5">
      <Link
        href={`/loan/${loan.id}`}
        className="inline-flex items-center gap-1 text-sm text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
      >
        <ArrowLeft size={14} /> Back to loan
      </Link>

      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative">
          <span className="chip chip-brand">Edit loan</span>
          <h1 className="mt-3 text-2xl font-semibold">{loan.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-muted)]">
            Change the name, start date or any other term — your EMI, schedule and projections recompute instantly.
          </p>
        </div>
      </section>

      <LoanForm loan={loan} />
    </div>
  );
}
