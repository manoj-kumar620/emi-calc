import { addDays, differenceInMonths, isAfter, parseISO } from "date-fns";

import { computeLoan } from "@/lib/loan-engine";
import { Loan, LoanType, Payment } from "@/types/loan";

export type ScoreImpact = "excellent" | "good" | "fair" | "poor";

export interface ScoreFactor {
  key: string;
  label: string;
  /** Relative contribution to the final score, 0-1 (mirrors the real CIBIL weighting). */
  weight: number;
  /** This factor's own health, 0-100. */
  score: number;
  impact: ScoreImpact;
  /** Plain-language explanation backed by the user's real numbers. */
  detail: string;
}

export type ScoreBand = "Poor" | "Fair" | "Good" | "Very Good" | "Excellent";

export interface CreditScoreResult {
  /** 300-900, same range as CIBIL. */
  score: number;
  band: ScoreBand;
  hasData: boolean;
  factors: ScoreFactor[];
  recommendations: string[];
  // Headline stats used by the UI.
  totalSanctioned: number;
  totalOutstanding: number;
  utilizationPct: number;
  onTimePct: number;
  dueEmis: number;
  missedCount: number;
  lateFeeCount: number;
  avgAgeMonths: number;
}

// Secured products are treated as lower risk in a healthy credit mix.
const SECURED_TYPES: LoanType[] = ["home", "car", "education"];

const clamp = (value: number, min = 0, max = 100) => Math.min(Math.max(value, min), max);

const impactFromScore = (score: number): ScoreImpact => {
  if (score >= 80) return "excellent";
  if (score >= 60) return "good";
  if (score >= 40) return "fair";
  return "poor";
};

export const bandFromScore = (score: number): ScoreBand => {
  if (score >= 800) return "Excellent";
  if (score >= 750) return "Very Good";
  if (score >= 650) return "Good";
  if (score >= 550) return "Fair";
  return "Poor";
};

/**
 * Estimate a CIBIL-style credit health score (300-900) from the loans and
 * payments the user actually tracks in the app. This is NOT an official bureau
 * score — it has no access to external credit data — but it applies the same
 * five factors and weightings a real bureau uses, so it moves in the same
 * direction as a genuine score and explains exactly why.
 */
export function computeCreditScore(loans: Loan[], payments: Payment[] = []): CreditScoreResult {
  const today = new Date();

  if (loans.length === 0) {
    return {
      score: 0,
      band: "Poor",
      hasData: false,
      factors: [],
      recommendations: [],
      totalSanctioned: 0,
      totalOutstanding: 0,
      utilizationPct: 0,
      onTimePct: 0,
      dueEmis: 0,
      missedCount: 0,
      lateFeeCount: 0,
      avgAgeMonths: 0,
    };
  }

  let totalSanctioned = 0;
  let totalOutstanding = 0;
  let dueEmis = 0;
  let missedCount = 0;
  let lateFeeCount = 0;
  let ageMonthsSum = 0;
  let newAccounts = 0;
  let latePayments = 0;

  for (const loan of loans) {
    const computed = computeLoan(loan);
    totalSanctioned += loan.principal;
    totalOutstanding += computed.outstandingPrincipal;

    // Payment history comes from the amortization schedule: every EMI that has
    // already come due counts, and the ones marked overdue are the misses.
    for (const row of computed.schedule) {
      if (row.status === "paid" || row.status === "overdue") {
        dueEmis += 1;
        if (row.status === "overdue") missedCount += 1;
      }
    }

    const loanPayments = payments.filter((p) => p.loanId === loan.id);
    // A late-fee payment may duplicate a logged late-fee event, so take the larger count.
    lateFeeCount += Math.max(loan.lateFees.length, loanPayments.filter((p) => p.type === "late-fee").length);

    // An EMI recorded more than 5 days after its due date counts as a late payment.
    for (const p of loanPayments) {
      if (p.type !== "emi" || !p.emiMonthIndex) continue;
      const row = computed.schedule[p.emiMonthIndex - 1];
      if (row && isAfter(parseISO(p.date), addDays(parseISO(row.emiDate), 5))) latePayments += 1;
    }

    const ageMonths = Math.max(differenceInMonths(today, parseISO(loan.startDate)), 0);
    ageMonthsSum += ageMonths;
    if (ageMonths < 6) newAccounts += 1;
  }

  const utilizationPct = totalSanctioned > 0 ? (totalOutstanding / totalSanctioned) * 100 : 0;
  const onTimePct = dueEmis > 0 ? ((dueEmis - missedCount) / dueEmis) * 100 : 100;
  const avgAgeMonths = Math.round(ageMonthsSum / loans.length);
  const distinctTypes = new Set(loans.map((l) => l.loanType)).size;
  const hasSecured = loans.some((l) => SECURED_TYPES.includes(l.loanType));

  // 1. Payment history (35%) — the single biggest driver. Each missed EMI and
  //    late fee chips away from a perfect 100.
  const paymentHistoryScore =
    dueEmis === 0
      ? 70 // thin file: no track record yet, so neither rewarded nor punished
      : clamp(100 - missedCount * 14 - lateFeeCount * 5 - latePayments * 4);

  // 2. Credit utilization (30%) — how much of the sanctioned credit is still
  //    owed. Installment loans start near 100%, so the curve is gentle.
  const utilizationScore = clamp(112 - utilizationPct);

  // 3. Credit age (15%) — older accounts signal stability. Maxes out at 5 yrs.
  const ageScore = clamp(20 + (avgAgeMonths / 60) * 80);

  // 4. Credit mix (10%) — variety of products, with a nudge for secured credit.
  const mixScore = clamp(
    (distinctTypes >= 3 ? 100 : distinctTypes === 2 ? 78 : 55) + (hasSecured ? 0 : -10),
  );

  // 5. New credit (10%) — many freshly opened accounts look like credit hunger.
  const newCreditScore = clamp(100 - newAccounts * 22);

  const factors: ScoreFactor[] = [
    {
      key: "payment-history",
      label: "Payment History",
      weight: 0.35,
      score: paymentHistoryScore,
      impact: impactFromScore(paymentHistoryScore),
      detail:
        dueEmis === 0
          ? "No EMIs have come due yet — your repayment track record is still building."
          : `${dueEmis - missedCount} of ${dueEmis} due EMIs paid on time` +
            (missedCount > 0 ? `, ${missedCount} overdue` : "") +
            (lateFeeCount > 0 ? `, ${lateFeeCount} late fee(s)` : "") +
            (latePayments > 0 ? `, ${latePayments} paid late` : "") +
            ".",
    },
    {
      key: "utilization",
      label: "Credit Utilization",
      weight: 0.3,
      score: utilizationScore,
      impact: impactFromScore(utilizationScore),
      detail: `${utilizationPct.toFixed(0)}% of your sanctioned credit is still outstanding. Lower is better.`,
    },
    {
      key: "credit-age",
      label: "Credit Age",
      weight: 0.15,
      score: ageScore,
      impact: impactFromScore(ageScore),
      detail: `Your loans are ${avgAgeMonths} month(s) old on average. Longer histories score higher.`,
    },
    {
      key: "credit-mix",
      label: "Credit Mix",
      weight: 0.1,
      score: mixScore,
      impact: impactFromScore(mixScore),
      detail:
        `${distinctTypes} loan type(s)` +
        (hasSecured ? " including secured credit." : ", no secured credit yet."),
    },
    {
      key: "new-credit",
      label: "New Credit",
      weight: 0.1,
      score: newCreditScore,
      impact: impactFromScore(newCreditScore),
      detail:
        newAccounts === 0
          ? "No loans opened in the last 6 months — steady and healthy."
          : `${newAccounts} loan(s) opened in the last 6 months. Frequent new credit lowers the score.`,
    },
  ];

  const weighted = factors.reduce((sum, f) => sum + f.score * f.weight, 0);
  const score = Math.round(300 + (weighted / 100) * 600);

  const recommendations: string[] = [];
  if (missedCount > 0) {
    recommendations.push("Clear overdue EMIs first — payment history is 35% of your score.");
  }
  if (utilizationPct > 60) {
    recommendations.push("Make part-payments to bring outstanding debt below 60% of what was sanctioned.");
  }
  if (avgAgeMonths < 12) {
    recommendations.push("Keep your oldest loan running; credit age improves simply with time.");
  }
  if (!hasSecured) {
    recommendations.push("A secured loan (home/car) added to the mix can lift your credit mix score.");
  }
  if (newAccounts >= 2) {
    recommendations.push("Avoid opening new loans for a few months to recover the new-credit factor.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Great shape — keep paying on time and your score will stay strong.");
  }

  return {
    score,
    band: bandFromScore(score),
    hasData: true,
    factors,
    recommendations,
    totalSanctioned,
    totalOutstanding,
    utilizationPct,
    onTimePct,
    dueEmis,
    missedCount,
    lateFeeCount,
    avgAgeMonths,
  };
}
