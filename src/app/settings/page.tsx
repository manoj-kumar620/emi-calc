"use client";

import { useRef, useState } from "react";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import { Coins, DatabaseBackup, Download, FileSpreadsheet, FileText, RefreshCcw, Trash2, Undo2, Upload, WifiOff, X } from "lucide-react";
import { computeLoan } from "@/lib/loan-engine";
import { CURRENCIES } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

export default function SettingsPage() {
  const loans = useLoanStore((s) => s.loans);
  const seedDemoData = useLoanStore((s) => s.seedDemoData);
  const hasHydrated = useLoanStore((s) => s.hasHydrated);
  const settings = useLoanStore((s) => s.settings);
  const setSettings = useLoanStore((s) => s.setSettings);
  const replaceAll = useLoanStore((s) => s.replaceAll);
  const resetAllData = useLoanStore((s) => s.resetAllData);
  const restoreLastReset = useLoanStore((s) => s.restoreLastReset);
  const discardResetBackup = useLoanStore((s) => s.discardResetBackup);
  const resetBackup = useLoanStore((s) => s.resetBackup);
  const [message, setMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const CONFIRM_WORD = "confirm";
  const canReset = resetConfirmText.trim().toLowerCase() === CONFIRM_WORD;

  const notify = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(null), 2500);
  };

  const disabled = loans.length === 0;

  const onCurrencyChange = (code: string) => {
    const option = CURRENCIES.find((c) => c.code === code);
    if (!option) return;
    setSettings({ currency: option.code, locale: option.locale });
    notify(`Currency set to ${option.code}`);
  };

  const exportBackup = () => {
    const s = useLoanStore.getState();
    const data = {
      app: "EMI Pilot",
      version: 1,
      exportedAt: new Date().toISOString(),
      loans: s.loans,
      payments: s.payments,
      selectedLoanId: s.selectedLoanId,
      settings: s.settings,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `emi-pilot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify("Backup downloaded");
  };

  const importBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.loans)) throw new Error("Missing loans");
        if (loans.length > 0 && !window.confirm("This replaces all current loans and payments in your account. Continue?")) {
          return;
        }
        replaceAll({
          loans: parsed.loans,
          payments: Array.isArray(parsed.payments) ? parsed.payments : [],
          selectedLoanId: typeof parsed.selectedLoanId === "string" ? parsed.selectedLoanId : null,
          settings: parsed.settings,
        });
        notify("Backup restored");
      } catch {
        notify("Invalid backup file");
      }
    };
    reader.onerror = () => notify("Could not read file");
    reader.readAsText(file);
  };

  const exportExcel = () => {
    if (disabled) return;
    const rows = loans.flatMap((loan) => {
      const computed = computeLoan(loan);
      return computed.schedule.map((row) => ({
        loan: loan.name,
        emiDate: row.emiDate,
        emiAmount: row.emiAmount,
        interestPaid: row.interestPaid,
        principalPaid: row.principalPaid,
        outstandingBalance: row.outstandingBalance,
      }));
    });

    const sheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "EMI-Schedule");
    XLSX.writeFile(workbook, "loan-emi-report.xlsx");
    notify("Excel exported");
  };

  const exportPdf = () => {
    if (disabled) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Loan EMI Management Summary", 14, 20);
    let y = 35;

    loans.forEach((loan) => {
      const computed = computeLoan(loan);
      doc.setFontSize(11);
      doc.text(`${loan.name} | EMI: ${computed.emi.toFixed(0)} | Outstanding: ${computed.outstandingPrincipal.toFixed(0)}`, 14, y);
      y += 8;
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
    });

    doc.save("loan-summary.pdf");
    notify("PDF exported");
  };

  const confirmReset = () => {
    if (!canReset) return;
    resetAllData();
    setShowResetConfirm(false);
    setResetConfirmText("");
    notify("All data reset — you can still restore it below");
  };

  const cancelReset = () => {
    setShowResetConfirm(false);
    setResetConfirmText("");
  };

  const restoreReset = () => {
    restoreLastReset();
    notify("Data restored");
  };

  return (
    <div className="space-y-5">
      <section className="card-elevated p-6">
        <span className="chip chip-brand">Settings</span>
        <h1 className="mt-3 text-2xl font-semibold">Reports &amp; data</h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-muted)]">
          Export your loan data, back it up and manage your account data.
        </p>
        {message && (
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
            <Download size={14} /> {message}
          </p>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]">
              <FileText size={16} />
            </span>
            <h3 className="text-base font-semibold">Export reports</h3>
          </div>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Generate a summary PDF or a full amortization workbook.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={exportPdf} disabled={disabled} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
              <FileText size={15} /> Export PDF
            </button>
            <button onClick={exportExcel} disabled={disabled} className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50">
              <FileSpreadsheet size={15} /> Export Excel
            </button>
          </div>
          {disabled && hasHydrated && (
            <p className="mt-3 text-xs text-[var(--foreground-muted)]">Add a loan first to enable exports.</p>
          )}
        </article>

        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <WifiOff size={16} />
            </span>
            <h3 className="text-base font-semibold">Account &amp; sync</h3>
          </div>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Your loans are saved to your account, so you see the same data when you sign in on any device. This browser keeps a temporary copy that is cleared when you log out.
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-[var(--foreground-muted)]">
            <li>· Sign in on any device to see your loans.</li>
            <li>· Add to home screen for a native-app feel.</li>
            <li>· Only you can see your data. Keep your own copy with Backup &amp; restore.</li>
          </ul>
        </article>

        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
              <Coins size={16} />
            </span>
            <h3 className="text-base font-semibold">Currency</h3>
          </div>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Pick the currency and number format used across the app.
          </p>
          <select
            value={settings.currency}
            onChange={(e) => onCurrencyChange(e.target.value)}
            className="input-base mt-4 max-w-xs"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </article>

        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">
              <DatabaseBackup size={16} />
            </span>
            <h3 className="text-base font-semibold">Backup &amp; restore</h3>
          </div>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Save a complete JSON backup of your loans, payments and settings — then restore it on another device or browser.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={exportBackup} disabled={disabled} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
              <Download size={15} /> Export backup
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="btn-secondary">
              <Upload size={15} /> Restore backup
            </button>
            <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={importBackup} className="hidden" />
          </div>
          <p className="mt-3 text-xs text-[var(--foreground-muted)]">Restoring replaces all current data in your account.</p>
        </article>

        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              <RefreshCcw size={16} />
            </span>
            <h3 className="text-base font-semibold">Sample data</h3>
          </div>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Try the app instantly with a realistic ₹45L home loan and a few simulated events.
          </p>
          <button onClick={() => { seedDemoData(); notify("Sample loan added"); }} className="btn-secondary mt-4">
            <RefreshCcw size={15} /> Load sample loan
          </button>
        </article>

        <article className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              <Trash2 size={16} />
            </span>
            <h3 className="text-base font-semibold">Danger zone</h3>
          </div>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            This clears every loan and payment in your account. A one-time snapshot is kept in this browser so you can restore it afterwards.
          </p>

          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              disabled={disabled}
              className="btn-secondary mt-4 border-rose-300 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/40 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <Trash2 size={15} /> Reset all data
            </button>
          ) : (
            <div className="mt-4 rounded-lg border border-rose-300 bg-rose-50/60 p-4 dark:border-rose-500/40 dark:bg-rose-500/10">
              <label htmlFor="reset-confirm" className="block text-sm font-medium text-rose-700 dark:text-rose-300">
                Type <span className="font-mono font-semibold">confirm</span> to reset all data
              </label>
              <input
                id="reset-confirm"
                autoFocus
                autoComplete="off"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canReset) confirmReset();
                  if (e.key === "Escape") cancelReset();
                }}
                placeholder="confirm"
                className="input-base mt-2 max-w-xs"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={confirmReset}
                  disabled={!canReset}
                  className="btn-secondary border-rose-300 text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-500/40 dark:text-rose-400 dark:hover:bg-rose-500/10"
                >
                  <Trash2 size={15} /> Reset now
                </button>
                <button onClick={cancelReset} className="btn-secondary">
                  <X size={15} /> Cancel
                </button>
              </div>
            </div>
          )}

          {resetBackup && (
            <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
              <div className="flex items-center gap-2">
                <Undo2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-medium">Restore last reset</span>
              </div>
              <p className="mt-1 text-xs text-[var(--foreground-muted)]">
                {resetBackup.loans.length} loan{resetBackup.loans.length === 1 ? "" : "s"} and {resetBackup.payments.length} payment
                {resetBackup.payments.length === 1 ? "" : "s"} were reset on {new Date(resetBackup.resetAt).toLocaleString()}. Restoring
                replaces current data with that snapshot.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={restoreReset} className="btn-primary">
                  <Undo2 size={15} /> Restore data
                </button>
                <button onClick={() => { discardResetBackup(); notify("Backup snapshot discarded"); }} className="btn-secondary">
                  <X size={15} /> Discard snapshot
                </button>
              </div>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
