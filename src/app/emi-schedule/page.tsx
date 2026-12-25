"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, CheckCircle2, FileSpreadsheet, FileText, Plus, Share2 } from "lucide-react";
import { AmortizationTable } from "@/components/loan/amortization-table";
import { computeLoan } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { exportScheduleExcel, exportSchedulePdf, shareSchedulePdf } from "@/lib/schedule-export";
import { useLoanStore } from "@/store/loan-store";
import { useIsClient } from "@/lib/use-is-client";

export default function EmiSchedulePage() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const selectLoan = useLoanStore((s) => s.selectLoan);

  const loan = useMemo(() => loans.find((item) => item.id === selectedLoanId) ?? loans[0], [loans, selectedLoanId]);

  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "excel" | "pdf" | "share">(null);
  const isClient = useIsClient();
  const shareSupported =
    isClient && typeof navigator.share === "function" && typeof navigator.canShare === "function";

  useEffect(() => {
    if (!status) return;
    const id = window.setTimeout(() => setStatus(null), 2800);
    return () => window.clearTimeout(id);
  }, [status]);

  if (!loan) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 border-dashed p-6">
        <CalendarClock size={24} className="text-[var(--brand)]" />
        <div>
          <h2 className="text-lg font-semibold">No loan yet</h2>
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">Create a loan to see its month-by-month repayment plan.</p>
        </div>
        <Link href="/add-loan" className="btn-primary">
          <Plus size={15} /> Add loan
        </Link>
      </div>
    );
  }

  const computed = computeLoan(loan);
  const totalPrincipal = loan.principal;
  const totalInterest = computed.totalInterest;
  const totalRepayment = computed.totalRepayment;

  const handleExcel = async () => {
    setBusy("excel");
    try {
      exportScheduleExcel(loan, computed.schedule);
      setStatus("Excel downloaded");
    } catch {
      setStatus("Excel export failed");
    } finally {
      setBusy(null);
    }
  };

  const handlePdf = async () => {
    setBusy("pdf");
    try {
      exportSchedulePdf(loan, computed.schedule);
      setStatus("PDF downloaded");
    } catch {
      setStatus("PDF export failed");
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    setBusy("share");
    try {
      const result = await shareSchedulePdf(loan, computed.schedule);
      setStatus(result === "shared" ? "Shared successfully" : "PDF downloaded (sharing unsupported)");
    } catch {
      setStatus("Sharing failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Amortization</p>
          <h1 className="mt-1 text-2xl font-semibold">EMI Schedule</h1>
          <p className="text-sm text-[var(--foreground-muted)]">Every monthly installment broken down to the rupee.</p>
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

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card-elevated p-4">
          <p className="text-xs text-[var(--foreground-muted)]">Principal</p>
          <p className="mt-1 text-xl font-semibold">{money(totalPrincipal)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs text-[var(--foreground-muted)]">Interest</p>
          <p className="mt-1 text-xl font-semibold">{money(totalInterest)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs text-[var(--foreground-muted)]">Total repayment</p>
          <p className="mt-1 text-xl font-semibold">{money(totalRepayment)}</p>
        </div>
      </section>

      <section className="card-elevated flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm font-semibold">Export &amp; share</p>
          <p className="text-xs text-[var(--foreground-muted)]">
            Generate a printable PDF or a full-detail Excel workbook for {loan.name}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handlePdf} disabled={busy !== null} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
            <FileText size={15} /> {busy === "pdf" ? "Preparing…" : "Export PDF"}
          </button>
          <button type="button" onClick={handleExcel} disabled={busy !== null} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60">
            <FileSpreadsheet size={15} /> {busy === "excel" ? "Preparing…" : "Export Excel"}
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={busy !== null}
            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
            title={shareSupported ? "Share via apps" : "Share API not available — will download PDF"}
          >
            <Share2 size={15} /> {busy === "share" ? "Opening…" : "Share"}
          </button>
        </div>
        {status && (
          <div className="basis-full inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 size={14} /> {status}
          </div>
        )}
      </section>

      <AmortizationTable schedule={computed.schedule} loanId={loan.id} />
    </div>
  );
}
