"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, format } from "date-fns";
import { LateFeeEvent, Loan, PartPayment, Payment, RateChangeEvent } from "@/types/loan";
import { setMoneyFormat } from "@/lib/format";

export interface AppSettings {
  currency: string;
  locale: string;
  /** The user's actual bureau score (CIBIL/Experian), entered manually. */
  actualCreditScore?: number | null;
  /** ISO date the actual score was last reported, for "as of" display. */
  actualCreditScoreUpdatedAt?: string | null;
}

const defaultSettings: AppSettings = { currency: "INR", locale: "en-IN" };

const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).replace("0.", "").slice(0, 8)}`;

const sampleLoan: Loan = {
  id: uid(),
  name: "Home Loan - Primary",
  loanType: "home",
  principal: 4500000,
  annualRate: 8.6,
  tenureMonths: 240,
  startDate: format(new Date(), "yyyy-MM-dd"),
  emiDebitDay: 5,
  processingFees: 7500,
  interestKind: "floating",
  partPayments: [],
  rateChanges: [],
  lateFees: [],
  emiHolidays: [],
  missedEmiDates: [],
  createdAt: new Date().toISOString(),
};

export interface BackupData {
  loans: Loan[];
  payments: Payment[];
  selectedLoanId: string | null;
  settings?: AppSettings;
}

/** A snapshot captured just before a full reset, so the user can undo it. */
export interface ResetBackup extends BackupData {
  settings: AppSettings;
  resetAt: string;
}

interface LoanState {
  loans: Loan[];
  selectedLoanId: string | null;
  payments: Payment[];
  settings: AppSettings;
  hasHydrated: boolean;
  /** Snapshot of the last reset, kept locally so a reset can be undone. */
  resetBackup: ResetBackup | null;
  addLoan: (loan: Omit<Loan, "id" | "createdAt">) => string;
  updateLoan: (id: string, patch: Partial<Loan>) => void;
  removeLoan: (id: string) => void;
  selectLoan: (id: string | null) => void;
  addPartPayment: (loanId: string, pp: Omit<PartPayment, "id">) => void;
  removePartPayment: (loanId: string, ppId: string) => void;
  addRateChange: (loanId: string, rc: Omit<RateChangeEvent, "id">) => void;
  removeRateChange: (loanId: string, id: string) => void;
  addLateFee: (loanId: string, fee: Omit<LateFeeEvent, "id">) => void;
  removeLateFee: (loanId: string, id: string) => void;
  addEmiHoliday: (loanId: string, date: string) => void;
  removeEmiHoliday: (loanId: string, date: string) => void;
  addMissedEmi: (loanId: string, date: string) => void;
  removeMissedEmi: (loanId: string, date: string) => void;
  addPayment: (payment: Omit<Payment, "id" | "createdAt">) => string;
  updatePayment: (id: string, patch: Partial<Payment>) => void;
  removePayment: (id: string) => void;
  seedDemoData: () => void;
  setSettings: (patch: Partial<AppSettings>) => void;
  replaceAll: (data: BackupData) => void;
  resetAllData: () => void;
  restoreLastReset: () => void;
  discardResetBackup: () => void;
  setHasHydrated: (value: boolean) => void;
}

export const useLoanStore = create<LoanState>()(
  persist(
    (set) => ({
      loans: [],
      selectedLoanId: null,
      payments: [],
      settings: defaultSettings,
      hasHydrated: false,
      resetBackup: null,
      addLoan: (loan) => {
        const id = uid();
        set((state) => ({
          loans: [...state.loans, { ...loan, id, createdAt: new Date().toISOString() }],
          selectedLoanId: id,
        }));
        return id;
      },
      updateLoan: (id, patch) => {
        set((state) => ({
          loans: state.loans.map((loan) => (loan.id === id ? { ...loan, ...patch } : loan)),
        }));
      },
      removeLoan: (id) => {
        set((state) => {
          const next = state.loans.filter((loan) => loan.id !== id);
          const selectedLoanId = state.selectedLoanId === id ? (next[0]?.id ?? null) : state.selectedLoanId;
          const payments = state.payments.filter((p) => p.loanId !== id);
          return { loans: next, selectedLoanId, payments };
        });
      },
      selectLoan: (id) => set({ selectedLoanId: id }),
      addPartPayment: (loanId, pp) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? {
                  ...loan,
                  partPayments: [...loan.partPayments, { ...pp, id: uid() }],
                }
              : loan,
          ),
        }));
      },
      removePartPayment: (loanId, ppId) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, partPayments: loan.partPayments.filter((pp) => pp.id !== ppId) }
              : loan,
          ),
        }));
      },
      addRateChange: (loanId, rc) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, rateChanges: [...loan.rateChanges, { ...rc, id: uid() }] }
              : loan,
          ),
        }));
      },
      removeRateChange: (loanId, id) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, rateChanges: loan.rateChanges.filter((rc) => rc.id !== id) }
              : loan,
          ),
        }));
      },
      addLateFee: (loanId, fee) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, lateFees: [...loan.lateFees, { ...fee, id: uid() }] }
              : loan,
          ),
        }));
      },
      removeLateFee: (loanId, id) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, lateFees: loan.lateFees.filter((fee) => fee.id !== id) }
              : loan,
          ),
        }));
      },
      addEmiHoliday: (loanId, date) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId && !loan.emiHolidays.includes(date)
              ? { ...loan, emiHolidays: [...loan.emiHolidays, date].sort() }
              : loan,
          ),
        }));
      },
      removeEmiHoliday: (loanId, date) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, emiHolidays: loan.emiHolidays.filter((d) => d !== date) }
              : loan,
          ),
        }));
      },
      addMissedEmi: (loanId, date) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId && !loan.missedEmiDates.includes(date)
              ? { ...loan, missedEmiDates: [...loan.missedEmiDates, date].sort() }
              : loan,
          ),
        }));
      },
      removeMissedEmi: (loanId, date) => {
        set((state) => ({
          loans: state.loans.map((loan) =>
            loan.id === loanId
              ? { ...loan, missedEmiDates: loan.missedEmiDates.filter((d) => d !== date) }
              : loan,
          ),
        }));
      },
      addPayment: (payment) => {
        const id = uid();
        set((state) => ({
          payments: [
            ...(state.payments ?? []),
            { ...payment, id, createdAt: new Date().toISOString() },
          ],
        }));
        return id;
      },
      updatePayment: (id, patch) => {
        set((state) => ({
          payments: (state.payments ?? []).map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }));
      },
      removePayment: (id) => {
        set((state) => ({
          payments: (state.payments ?? []).filter((p) => p.id !== id),
        }));
      },
      seedDemoData: () => {
        set((state) => {
          if (state.loans.length > 0) {
            return state;
          }

          const demo = {
            ...sampleLoan,
            partPayments: [
              {
                id: uid(),
                amount: 120000,
                date: format(addDays(new Date(), 80), "yyyy-MM-dd"),
                chargeType: "percent" as const,
                chargeValue: 2,
                recastMode: "reduce_tenure" as const,
              },
            ],
            lateFees: [
              {
                id: uid(),
                amount: 1500,
                date: format(addDays(new Date(), -35), "yyyy-MM-dd"),
                reason: "Auto-debit failed",
              },
            ],
            rateChanges: [
              {
                id: uid(),
                date: format(addDays(new Date(), 180), "yyyy-MM-dd"),
                annualRate: 9.1,
              },
            ],
          };

          return { loans: [demo], selectedLoanId: demo.id };
        });
      },
      setSettings: (patch) => {
        set((state) => {
          const settings = { ...state.settings, ...patch };
          setMoneyFormat(settings.currency, settings.locale);
          return { settings };
        });
      },
      replaceAll: (data) => {
        set((state) => {
          const settings = data.settings ?? state.settings;
          setMoneyFormat(settings.currency, settings.locale);
          return {
            loans: data.loans ?? [],
            payments: data.payments ?? [],
            selectedLoanId: data.selectedLoanId ?? data.loans?.[0]?.id ?? null,
            settings,
          };
        });
      },
      resetAllData: () => {
        set((state) => ({
          // Snapshot everything first so the wipe can be undone. Only the most
          // recent reset is retained.
          resetBackup: {
            loans: state.loans,
            payments: state.payments,
            selectedLoanId: state.selectedLoanId,
            settings: state.settings,
            resetAt: new Date().toISOString(),
          },
          loans: [],
          payments: [],
          selectedLoanId: null,
        }));
      },
      restoreLastReset: () => {
        set((state) => {
          const backup = state.resetBackup;
          if (!backup) return state;
          const settings = backup.settings ?? state.settings;
          setMoneyFormat(settings.currency, settings.locale);
          return {
            loans: backup.loans ?? [],
            payments: backup.payments ?? [],
            selectedLoanId: backup.selectedLoanId ?? backup.loans?.[0]?.id ?? null,
            settings,
            resetBackup: null,
          };
        });
      },
      discardResetBackup: () => set({ resetBackup: null }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: "emi-loan-store",
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Apply the persisted currency before the first paint so amounts
          // render in the user's chosen format.
          const settings = state.settings ?? defaultSettings;
          setMoneyFormat(settings.currency, settings.locale);
        }
        state?.setHasHydrated(true);
      },
    },
  ),
);
