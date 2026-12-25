import { addMonths, format, isBefore, isEqual, parseISO } from "date-fns";
import {
  AmortizationEntry,
  Loan,
  LoanComputation,
  PartPayment,
  RateChangeEvent,
} from "@/types/loan";
import { round2 } from "@/lib/format";

const monthlyRate = (annualRate: number) => annualRate / 12 / 100;

export const calculateEmi = (
  principal: number,
  annualRate: number,
  tenureMonths: number,
): number => {
  if (tenureMonths <= 0) {
    return 0;
  }
  const r = monthlyRate(annualRate);
  if (r === 0) {
    return round2(principal / tenureMonths);
  }
  const factor = Math.pow(1 + r, tenureMonths);
  return round2((principal * r * factor) / (factor - 1));
};

const normalizeToDebitDay = (date: Date, debitDay: number): Date => {
  const clamped = Math.min(Math.max(debitDay, 1), 28);
  const normalized = new Date(date);
  normalized.setDate(clamped);
  return normalized;
};

const getMonthlyEvents = <T extends { date: string }>(
  events: T[],
  monthDate: Date,
  consumed: Set<string>,
): T[] => {
  return events.filter((event) => {
    if (consumed.has(event.date + JSON.stringify(event))) {
      return false;
    }
    const d = parseISO(event.date);
    return d.getMonth() === monthDate.getMonth() && d.getFullYear() === monthDate.getFullYear();
  });
};

const applyRateChange = (
  currentRate: number,
  rateChanges: RateChangeEvent[],
  dueDate: Date,
): number => {
  let applied = currentRate;
  for (const change of rateChanges) {
    const changeDate = parseISO(change.date);
    if (isBefore(changeDate, dueDate) || isEqual(changeDate, dueDate)) {
      applied = change.annualRate;
    }
  }
  return applied;
};

const getPrepaymentCharge = (pp: PartPayment) => {
  if (pp.chargeType === "percent") {
    return round2((pp.amount * pp.chargeValue) / 100);
  }
  return round2(pp.chargeValue);
};

const isHolidayMonth = (holidays: string[], dueDate: Date) => {
  return holidays.some((h) => {
    const date = parseISO(h);
    return date.getMonth() === dueDate.getMonth() && date.getFullYear() === dueDate.getFullYear();
  });
};

const statusFromDate = (dueDate: Date, missedEmiDates: string[], today: Date): AmortizationEntry["status"] => {
  const isMissed = missedEmiDates.some((d) => {
    const md = parseISO(d);
    return md.getFullYear() === dueDate.getFullYear() && md.getMonth() === dueDate.getMonth();
  });

  if (isMissed && isBefore(dueDate, today)) {
    return "overdue";
  }
  if (dueDate.getMonth() === today.getMonth() && dueDate.getFullYear() === today.getFullYear()) {
    return "next";
  }
  return isBefore(dueDate, today) ? "paid" : "pending";
};

interface StrategyResult {
  revisedEmi: number;
  revisedTenureMonths: number;
  interestSaved: number;
}

const compareWithBaseline = (loan: Loan): StrategyResult => {
  const baseline = computeLoan(loan, { includePartPayments: false, includeStrategyCompare: false });
  const revised = computeLoan(loan, { includePartPayments: true, includeStrategyCompare: false });
  return {
    revisedEmi: revised.emi,
    revisedTenureMonths: revised.schedule.length,
    interestSaved: round2(baseline.totalInterest - revised.totalInterest),
  };
};

export const computeLoan = (
  loan: Loan,
  options: { includePartPayments?: boolean; includeStrategyCompare?: boolean } = {},
): LoanComputation => {
  const includePartPayments = options.includePartPayments ?? true;
  const includeStrategyCompare = options.includeStrategyCompare ?? true;
  const startDate = normalizeToDebitDay(parseISO(loan.startDate), loan.emiDebitDay);
  const sortedRateChanges = [...loan.rateChanges].sort((a, b) => a.date.localeCompare(b.date));
  const sortedPartPayments = includePartPayments
    ? [...loan.partPayments].sort((a, b) => a.date.localeCompare(b.date))
    : [];
  const sortedLateFees = [...loan.lateFees].sort((a, b) => a.date.localeCompare(b.date));

  let outstanding = loan.principal;
  let runningRate = loan.annualRate;
  let remainingTenure = loan.tenureMonths;
  let emi = calculateEmi(outstanding, runningRate, remainingTenure);

  let month = 0;
  let cumulativeInterest = 0;
  let cumulativePrincipal = 0;
  let totalCharges = loan.processingFees;
  const consumedPartPayments = new Set<string>();
  const consumedLateFees = new Set<string>();
  const schedule: AmortizationEntry[] = [];

  while (outstanding > 0.5 && month < loan.tenureMonths + 240) {
    month += 1;
    const dueDate = addMonths(startDate, month - 1);

    if (loan.interestKind === "floating") {
      const newRate = applyRateChange(runningRate, sortedRateChanges, dueDate);
      // Only re-derive the EMI when the rate actually moves; recomputing every
      // month silently turned "reduce tenure" part-payments into "reduce EMI".
      if (newRate !== runningRate) {
        runningRate = newRate;
        emi = calculateEmi(outstanding, runningRate, Math.max(remainingTenure, 1));
      }
    }

    const r = monthlyRate(runningRate);
    const interest = round2(outstanding * r);
    let emiAmount = Math.min(emi, outstanding + interest);
    let principalPaid = round2(Math.max(emiAmount - interest, 0));
    let partPaymentAmount = 0;
    let chargesPaid = 0;

    if (isHolidayMonth(loan.emiHolidays, dueDate) || isHolidayMonth(loan.missedEmiDates, dueDate)) {
      emiAmount = 0;
      principalPaid = 0;
      outstanding = round2(outstanding + interest);
    } else {
      outstanding = round2(Math.max(outstanding - principalPaid, 0));
    }

    const monthPartPayments = getMonthlyEvents(sortedPartPayments, dueDate, consumedPartPayments);
    for (const pp of monthPartPayments) {
      const key = pp.date + JSON.stringify(pp);
      consumedPartPayments.add(key);
      partPaymentAmount = round2(partPaymentAmount + pp.amount);
      const ppCharge = getPrepaymentCharge(pp);
      chargesPaid = round2(chargesPaid + ppCharge);

      outstanding = round2(Math.max(outstanding - pp.amount, 0));
      totalCharges = round2(totalCharges + ppCharge);

      if (pp.recastMode === "reduce_emi") {
        emi = calculateEmi(outstanding, runningRate, Math.max(remainingTenure - 1, 1));
      }
    }

    const monthLateFees = getMonthlyEvents(sortedLateFees, dueDate, consumedLateFees);
    for (const fee of monthLateFees) {
      const key = fee.date + JSON.stringify(fee);
      consumedLateFees.add(key);
      chargesPaid = round2(chargesPaid + fee.amount);
      totalCharges = round2(totalCharges + fee.amount);
      outstanding = round2(outstanding + fee.amount);
    }

    cumulativeInterest = round2(cumulativeInterest + interest);
    cumulativePrincipal = round2(cumulativePrincipal + principalPaid + partPaymentAmount);

    const progressPct = round2((cumulativePrincipal / loan.principal) * 100);

    schedule.push({
      monthIndex: month,
      emiDate: format(dueDate, "yyyy-MM-dd"),
      emiAmount,
      interestPaid: interest,
      principalPaid,
      partPaymentAmount,
      chargesPaid,
      outstandingBalance: Math.max(outstanding, 0),
      cumulativeInterest,
      cumulativePrincipal,
      progressPct: Math.min(progressPct, 100),
      status: statusFromDate(dueDate, loan.missedEmiDates, new Date()),
      annualRateApplied: runningRate,
    });

    remainingTenure -= 1;

    if (remainingTenure <= 0 && outstanding > 0.5) {
      remainingTenure = 1;
    }
  }

  const today = new Date();
  const paidTillDate = schedule.filter((row) => isBefore(parseISO(row.emiDate), today));
  const pending = schedule.filter((row) => !isBefore(parseISO(row.emiDate), today));
  const next = pending[0] ?? null;

  // `outstanding` is the balance after the full simulation runs to payoff (~0).
  // The balance as of today is the outstanding after the last elapsed EMI, or
  // the original principal if no EMI has been due yet.
  const currentOutstanding = paidTillDate.at(-1)?.outstandingBalance ?? loan.principal;

  const totalInterest = round2(schedule.reduce((sum, row) => sum + row.interestPaid, 0));
  const totalEmiPaid = round2(schedule.reduce((sum, row) => sum + row.emiAmount + row.partPaymentAmount, 0));
  const totalRepayment = round2(totalEmiPaid + totalCharges);

  const foreclosureCharges = round2(currentOutstanding * ((loan.foreclosureChargePct ?? 2) / 100));
  const foreclosureAmount = round2(currentOutstanding + foreclosureCharges);
  const remainingInterest = round2(
    schedule
      .filter((row) => !isBefore(parseISO(row.emiDate), today))
      .reduce((sum, row) => sum + row.interestPaid, 0),
  );
  const foreclosureSavings = round2(Math.max(remainingInterest - foreclosureCharges, 0));

  const strategy = includePartPayments && includeStrategyCompare
    ? compareWithBaseline({ ...loan, partPayments: sortedPartPayments })
    : { revisedEmi: emi, revisedTenureMonths: schedule.length, interestSaved: 0 };

  return {
    emi,
    totalInterest,
    totalRepayment,
    outstandingPrincipal: round2(currentOutstanding),
    totalPaid: totalEmiPaid,
    remainingTenureMonths: pending.length,
    paidInterestTillDate: round2(paidTillDate.reduce((sum, row) => sum + row.interestPaid, 0)),
    nextEmiDate: next?.emiDate ?? null,
    nextEmiAmount: next?.emiAmount ?? null,
    schedule,
    forecastInterest: round2(Math.max(totalInterest - (paidTillDate.at(-1)?.cumulativeInterest ?? 0), 0)),
    foreclosureAmount,
    foreclosureCharges,
    foreclosureSavings,
    closureBeneficial: foreclosureSavings > 0,
    revisedEmi: strategy.revisedEmi,
    revisedTenureMonths: strategy.revisedTenureMonths,
    interestSaved: strategy.interestSaved,
  };
};

export const monthsToYearsLabel = (months: number) => {
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) {
    return `${m} months`;
  }
  if (m === 0) {
    return `${y} years`;
  }
  return `${y} years ${m} months`;
};

export const getLoanAlerts = (loan: Loan) => {
  const computed = computeLoan(loan);
  const overdue = computed.schedule.filter((row) => row.status === "overdue").length;
  const reminders = [] as string[];

  if (computed.nextEmiDate) {
    reminders.push(`Upcoming EMI of ${computed.nextEmiAmount?.toFixed(0)} due on ${computed.nextEmiDate}`);
  }
  if (overdue > 0) {
    reminders.push(`${overdue} EMI(s) are overdue and need attention.`);
  }
  if (computed.remainingTenureMonths <= 6) {
    reminders.push("Loan closure is near. Consider foreclosure savings check.");
  }

  return reminders;
};
