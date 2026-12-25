export type LoanType = "home" | "personal" | "car" | "education" | "business" | "other";

export type InterestKind = "fixed" | "floating";

export type RecastMode = "reduce_emi" | "reduce_tenure";

export type PrepaymentChargeType = "percent" | "fixed";

export interface PartPayment {
  id: string;
  amount: number;
  date: string;
  chargeType: PrepaymentChargeType;
  chargeValue: number;
  recastMode: RecastMode;
}

export interface RateChangeEvent {
  id: string;
  date: string;
  annualRate: number;
}

export interface LateFeeEvent {
  id: string;
  date: string;
  amount: number;
  reason?: string;
}

export interface Loan {
  id: string;
  name: string;
  loanType: LoanType;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  startDate: string;
  emiDebitDay: number;
  processingFees: number;
  /** Bank's foreclosure/prepayment charge as % of outstanding. Defaults to 2. */
  foreclosureChargePct?: number;
  /** This loan's default prepayment (part-payment) charge. Defaults to 2%. */
  partPaymentChargeType?: PrepaymentChargeType;
  partPaymentChargeValue?: number;
  interestKind: InterestKind;
  partPayments: PartPayment[];
  rateChanges: RateChangeEvent[];
  lateFees: LateFeeEvent[];
  emiHolidays: string[];
  missedEmiDates: string[];
  createdAt: string;
}

export type PaymentType = "emi" | "part-payment" | "late-fee" | "processing-fee" | "prepayment-charge" | "other";

export type PaymentMethod = "auto-debit" | "upi" | "neft" | "imps" | "cash" | "cheque" | "card" | "other";

export interface Payment {
  id: string;
  loanId: string;
  date: string;
  amount: number;
  type: PaymentType;
  method: PaymentMethod;
  emiMonthIndex?: number;
  reference?: string;
  note?: string;
  createdAt: string;
}

export interface AmortizationEntry {
  monthIndex: number;
  emiDate: string;
  emiAmount: number;
  interestPaid: number;
  principalPaid: number;
  partPaymentAmount: number;
  chargesPaid: number;
  outstandingBalance: number;
  cumulativeInterest: number;
  cumulativePrincipal: number;
  progressPct: number;
  status: "paid" | "pending" | "overdue" | "next";
  annualRateApplied: number;
}

export interface LoanComputation {
  emi: number;
  totalInterest: number;
  totalRepayment: number;
  outstandingPrincipal: number;
  totalPaid: number;
  remainingTenureMonths: number;
  paidInterestTillDate: number;
  nextEmiDate: string | null;
  nextEmiAmount: number | null;
  schedule: AmortizationEntry[];
  forecastInterest: number;
  foreclosureAmount: number;
  foreclosureCharges: number;
  foreclosureSavings: number;
  closureBeneficial: boolean;
  revisedEmi: number;
  revisedTenureMonths: number;
  interestSaved: number;
}