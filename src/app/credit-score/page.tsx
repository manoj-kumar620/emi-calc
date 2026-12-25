"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Gauge, Info, Lightbulb, Pencil, Plus, TrendingUp, X } from "lucide-react";

import { CreditScoreGauge } from "@/components/credit-score-gauge";
import { bandFromScore, computeCreditScore, ScoreImpact } from "@/lib/credit-score";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

const IMPACT_STYLE: Record<ScoreImpact, string> = {
  excellent: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  good: "bg-lime-50 text-lime-700 dark:bg-lime-500/10 dark:text-lime-300",
  fair: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  poor: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
};

const BAR_COLOR: Record<ScoreImpact, string> = {
  excellent: "bg-emerald-500",
  good: "bg-lime-500",
  fair: "bg-amber-500",
  poor: "bg-red-500",
};

export default function CreditScorePage() {
  const loans = useLoanStore((s) => s.loans);
  const payments = useLoanStore((s) => s.payments);
  const settings = useLoanStore((s) => s.settings);
  const setSettings = useLoanStore((s) => s.setSettings);

  const result = useMemo(() => computeCreditScore(loans, payments), [loans, payments]);

  const actualScore = settings.actualCreditScore ?? null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const startEdit = () => {
    setDraft(actualScore ? String(actualScore) : "");
    setEditing(true);
  };

  const saveActual = () => {
    const value = Number(draft);
    if (!Number.isFinite(value) || value < 300 || value > 900) return;
    setSettings({
      actualCreditScore: Math.round(value),
      actualCreditScoreUpdatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  const clearActual = () => {
    setSettings({ actualCreditScore: null, actualCreditScoreUpdatedAt: null });
    setEditing(false);
  };

  if (!result.hasData && actualScore === null) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 border-dashed p-6">
        <Gauge size={22} className="text-[var(--brand)]" />
        <h2 className="text-lg font-semibold">No credit score yet</h2>
        <p className="text-sm text-[var(--foreground-muted)]">
          Add a loan and track its EMIs — your credit health score is computed from your real repayment behaviour.
        </p>
        <Link href="/add-loan" className="btn-primary"><Plus size={15} /> Add loan</Link>
      </div>
    );
  }

  // The gauge shows your real reported score when you've entered one; otherwise
  // it falls back to the in-app estimate.
  const displayScore = actualScore ?? result.score;
  const displayBand = bandFromScore(displayScore);
  const updatedLabel = settings.actualCreditScoreUpdatedAt
    ? new Date(settings.actualCreditScoreUpdatedAt).toLocaleDateString()
    : null;

  return (
    <div className="space-y-5">
      <section>
        <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Credit health</p>
        <h1 className="mt-1 text-2xl font-semibold">Credit Score</h1>
        <p className="text-sm text-[var(--foreground-muted)]">
          {actualScore !== null
            ? "Your reported bureau score, with an in-app estimate from your tracked loans."
            : "An estimate built from your tracked loans and payments — same factors a credit bureau uses."}
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-[auto_1fr]">
        <div className="card-elevated flex flex-col items-center justify-center gap-3 p-6">
          <CreditScoreGauge score={displayScore} band={displayBand} />

          {actualScore !== null ? (
            <div className="text-center">
              <p className="text-xs font-medium text-[var(--foreground-muted)]">
                Your reported score{updatedLabel ? ` · as of ${updatedLabel}` : ""}
              </p>
              {result.hasData && (
                <p className="text-xs text-[var(--foreground-muted)]">
                  In-app estimate: <span className="font-semibold">{result.score}</span> ({result.band})
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[var(--foreground-muted)]">In-app estimate</p>
          )}

          {editing ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={300}
                max={900}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="300–900"
                className="input-base w-28"
                autoFocus
              />
              <button onClick={saveActual} className="btn-primary !px-3 !py-2" aria-label="Save score"><Check size={15} /></button>
              <button onClick={() => setEditing(false)} className="btn-secondary !px-3 !py-2" aria-label="Cancel"><X size={15} /></button>
              {actualScore !== null && (
                <button onClick={clearActual} className="btn-ghost !px-2 text-xs text-rose-600 dark:text-rose-400">Remove</button>
              )}
            </div>
          ) : (
            <button onClick={startEdit} className="btn-secondary !py-2 text-sm">
              <Pencil size={14} /> {actualScore !== null ? "Update real score" : "Enter your real CIBIL score"}
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card-elevated p-4">
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Total sanctioned</p>
            <p className="mt-1 text-xl font-semibold">{money(result.totalSanctioned)}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Outstanding</p>
            <p className="mt-1 text-xl font-semibold">{money(result.totalOutstanding)}</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">On-time EMIs</p>
            <p className="mt-1 text-xl font-semibold">{result.onTimePct.toFixed(0)}%</p>
            <p className="text-xs text-[var(--foreground-muted)]">{result.dueEmis} due, {result.missedCount} missed</p>
          </div>
          <div className="card-elevated p-4">
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Utilization</p>
            <p className="mt-1 text-xl font-semibold">{result.utilizationPct.toFixed(0)}%</p>
            <p className="text-xs text-[var(--foreground-muted)]">of sanctioned credit</p>
          </div>
        </div>
      </section>

      {result.hasData && (
        <section className="card-elevated p-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]">
              <TrendingUp size={15} />
            </span>
            <h3 className="text-base font-semibold">What shapes your score</h3>
            {actualScore !== null && (
              <span className="text-xs text-[var(--foreground-muted)]">(explains the in-app estimate)</span>
            )}
          </div>
          <div className="mt-4 space-y-4">
            {result.factors.map((factor) => (
              <div key={factor.key}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{factor.label}</span>
                    <span className="text-xs text-[var(--foreground-muted)]">{Math.round(factor.weight * 100)}% weight</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${IMPACT_STYLE[factor.impact]}`}>
                    {factor.impact}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div className={`h-2 rounded-full transition-all duration-700 ${BAR_COLOR[factor.impact]}`} style={{ width: `${factor.score}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-[var(--foreground-muted)]">{factor.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {result.hasData && (
        <section className="card-elevated p-5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              <Lightbulb size={15} />
            </span>
            <h3 className="text-base font-semibold">How to improve</h3>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {result.recommendations.map((tip, i) => (
              <li key={i} className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2">{tip}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-xs text-[var(--foreground-muted)]">
        <Info size={14} className="mt-0.5 shrink-0" />
        The estimate is computed only from the loans you track here, not an official CIBIL / Experian report. Enter your real score above to display it — your actual bureau score also reflects credit cards, other lenders and hard enquiries.
      </p>
    </div>
  );
}
