"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Check, Receipt, RotateCcw } from "lucide-react";
import { AmortizationEntry } from "@/types/loan";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

const statusChip: Record<AmortizationEntry["status"], string> = {
  overdue: "chip-danger",
  next: "chip-warning",
  paid: "chip-success",
  pending: "chip-brand",
};

export function AmortizationTable({ schedule, loanId }: { schedule: AmortizationEntry[]; loanId?: string }) {
  const payments = useLoanStore((s) => s.payments);
  const addPayment = useLoanStore((s) => s.addPayment);
  const removePayment = useLoanStore((s) => s.removePayment);

  // Map each logged EMI payment for this loan to its month index, so rows can
  // show whether that installment is already marked as paid.
  const paidByMonth = useMemo(() => {
    const map = new Map<number, string>();
    if (!loanId) return map;
    for (const p of payments ?? []) {
      if (p.loanId === loanId && p.type === "emi" && typeof p.emiMonthIndex === "number") {
        map.set(p.emiMonthIndex, p.id);
      }
    }
    return map;
  }, [payments, loanId]);

  const markPaid = (row: AmortizationEntry) => {
    if (!loanId) return;
    addPayment({
      loanId,
      date: row.emiDate,
      amount: Math.round(row.emiAmount),
      type: "emi",
      method: "auto-debit",
      emiMonthIndex: row.monthIndex,
    });
  };

  return (
    <div className="card-elevated overflow-hidden p-0">
      <div className="max-h-[520px] overflow-auto">
        <table className="min-w-full whitespace-nowrap text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--surface-muted)] text-xs uppercase tracking-wider text-[var(--foreground-muted)]">
            <tr>
              <th className="px-4 py-3 font-semibold">Month</th>
              <th className="px-4 py-3 font-semibold">EMI date</th>
              <th className="px-4 py-3 text-right font-semibold">EMI</th>
              <th className="px-4 py-3 text-right font-semibold">Interest</th>
              <th className="px-4 py-3 text-right font-semibold">Principal</th>
              <th className="px-4 py-3 text-right font-semibold">Part-pay</th>
              <th className="px-4 py-3 text-right font-semibold">Outstanding</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              {loanId && <th className="px-4 py-3 text-right font-semibold">Action</th>}
            </tr>
          </thead>
          <tbody>
            {schedule.map((row) => {
              const paidId = paidByMonth.get(row.monthIndex);
              return (
                <tr
                  key={`${row.monthIndex}-${row.emiDate}`}
                  className="border-t border-[var(--border)] transition hover:bg-[var(--surface-muted)]"
                >
                  <td className="px-4 py-2.5 font-medium">{row.monthIndex}</td>
                  <td className="px-4 py-2.5 text-[var(--foreground-muted)]">{row.emiDate}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{money(row.emiAmount)}</td>
                  <td className="px-4 py-2.5 text-right text-[var(--foreground-muted)]">{money(row.interestPaid)}</td>
                  <td className="px-4 py-2.5 text-right">{money(row.principalPaid)}</td>
                  <td className="px-4 py-2.5 text-right">{row.partPaymentAmount > 0 ? money(row.partPaymentAmount) : "—"}</td>
                  <td className="px-4 py-2.5 text-right font-medium">{money(row.outstandingBalance)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`chip ${paidId ? "chip-success" : statusChip[row.status]}`}>
                      {paidId ? "paid" : row.status}
                    </span>
                  </td>
                  {loanId && (
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {paidId ? (
                          <button
                            type="button"
                            onClick={() => removePayment(paidId)}
                            className="btn-ghost !py-1 !px-2 text-xs"
                            title="Undo — mark as unpaid"
                          >
                            <RotateCcw size={13} /> Undo
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => markPaid(row)}
                              className="btn-secondary !py-1 !px-2 text-xs"
                              title="Mark this EMI as paid"
                            >
                              <Check size={13} /> Mark paid
                            </button>
                            <Link
                              href={{
                                pathname: "/payment-history",
                                query: {
                                  loanId,
                                  date: row.emiDate,
                                  amount: Math.round(row.emiAmount),
                                  monthIndex: row.monthIndex,
                                  type: "emi",
                                },
                              }}
                              className="btn-ghost !py-1 !px-2 text-xs"
                              title="Log with full details"
                            >
                              <Receipt size={13} />
                            </Link>
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
