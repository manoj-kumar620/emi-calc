"use client";

import { useState } from "react";
import { CalendarOff, Percent, Plus, ReceiptText, Trash2, TriangleAlert, Wallet } from "lucide-react";
import { money, pct } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { DatePicker } from "@/components/ui/date-picker";
import { Loan } from "@/types/loan";

const today = () => new Date().toISOString().slice(0, 10);

function SectionShell({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <article className="card-elevated p-5">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]">
          <Icon size={16} />
        </span>
        <div>
          <h3 className="text-base font-semibold">{title}</h3>
          <p className="text-xs text-[var(--foreground-muted)]">{hint}</p>
        </div>
      </div>
      <div className="mt-4 space-y-3">{children}</div>
    </article>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-dashed border-[var(--border)] px-3 py-2.5 text-xs text-[var(--foreground-muted)]">
      {text}
    </p>
  );
}

function DeleteButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="rounded-lg p-1.5 text-[var(--foreground-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
    >
      <Trash2 size={14} />
    </button>
  );
}

export function LoanEvents({ loan }: { loan: Loan }) {
  const removePartPayment = useLoanStore((s) => s.removePartPayment);
  const addRateChange = useLoanStore((s) => s.addRateChange);
  const removeRateChange = useLoanStore((s) => s.removeRateChange);
  const addLateFee = useLoanStore((s) => s.addLateFee);
  const removeLateFee = useLoanStore((s) => s.removeLateFee);
  const addEmiHoliday = useLoanStore((s) => s.addEmiHoliday);
  const removeEmiHoliday = useLoanStore((s) => s.removeEmiHoliday);
  const addMissedEmi = useLoanStore((s) => s.addMissedEmi);
  const removeMissedEmi = useLoanStore((s) => s.removeMissedEmi);

  // Rate change form
  const [rcDate, setRcDate] = useState(today());
  const [rcRate, setRcRate] = useState("");

  // Late fee form
  const [feeDate, setFeeDate] = useState(today());
  const [feeAmount, setFeeAmount] = useState("");
  const [feeReason, setFeeReason] = useState("");

  // Holiday / missed forms
  const [holidayDate, setHolidayDate] = useState(today());
  const [missedDate, setMissedDate] = useState(today());

  const sortedRateChanges = [...loan.rateChanges].sort((a, b) => a.date.localeCompare(b.date));
  const sortedLateFees = [...loan.lateFees].sort((a, b) => a.date.localeCompare(b.date));
  const sortedPartPayments = [...loan.partPayments].sort((a, b) => a.date.localeCompare(b.date));
  const sortedHolidays = [...loan.emiHolidays].sort();
  const sortedMissed = [...loan.missedEmiDates].sort();

  const submitRateChange = () => {
    const rate = Number(rcRate);
    if (!rcDate || !Number.isFinite(rate) || rate < 0 || rate > 45) return;
    addRateChange(loan.id, { date: rcDate, annualRate: rate });
    setRcRate("");
  };

  const submitLateFee = () => {
    const amount = Number(feeAmount);
    if (!feeDate || !Number.isFinite(amount) || amount <= 0) return;
    addLateFee(loan.id, { date: feeDate, amount, reason: feeReason.trim() || undefined });
    setFeeAmount("");
    setFeeReason("");
  };

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Loan events</h2>
        <p className="text-sm text-[var(--foreground-muted)]">
          Record real-world changes — they recompute your EMI, schedule and interest instantly.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Rate changes */}
        <SectionShell
          icon={Percent}
          title="Rate changes"
          hint={loan.interestKind === "floating" ? "Log every revised interest rate." : "Only applied on floating-rate loans."}
        >
          <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
            <DatePicker value={rcDate} onChange={setRcDate} placeholder="Effective date" />
            <input
              type="number"
              step="0.01"
              value={rcRate}
              onChange={(e) => setRcRate(e.target.value)}
              placeholder="New rate %"
              className="input-base w-full sm:w-32"
            />
            <button type="button" onClick={submitRateChange} className="btn-secondary whitespace-nowrap">
              <Plus size={15} /> Add
            </button>
          </div>
          {sortedRateChanges.length === 0 ? (
            <EmptyRow text="No rate changes recorded." />
          ) : (
            <ul className="space-y-2">
              {sortedRateChanges.map((rc) => (
                <li key={rc.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                  <span>
                    <span className="font-semibold">{pct(rc.annualRate)}</span>
                    <span className="ml-2 text-xs text-[var(--foreground-muted)]">from {rc.date}</span>
                  </span>
                  <DeleteButton onClick={() => removeRateChange(loan.id, rc.id)} label="Delete rate change" />
                </li>
              ))}
            </ul>
          )}
        </SectionShell>

        {/* Late fees */}
        <SectionShell icon={ReceiptText} title="Late fees / charges" hint="Penalties added to the outstanding balance.">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <DatePicker value={feeDate} onChange={setFeeDate} placeholder="Charge date" />
            <input
              type="number"
              value={feeAmount}
              onChange={(e) => setFeeAmount(e.target.value)}
              placeholder="Amount ₹"
              className="input-base w-full sm:w-32"
            />
            <input
              value={feeReason}
              onChange={(e) => setFeeReason(e.target.value)}
              placeholder="Reason (optional)"
              className="input-base sm:col-span-1"
            />
            <button type="button" onClick={submitLateFee} className="btn-secondary whitespace-nowrap">
              <Plus size={15} /> Add
            </button>
          </div>
          {sortedLateFees.length === 0 ? (
            <EmptyRow text="No late fees recorded." />
          ) : (
            <ul className="space-y-2">
              {sortedLateFees.map((fee) => (
                <li key={fee.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                  <span className="min-w-0">
                    <span className="font-semibold">{money(fee.amount)}</span>
                    <span className="ml-2 text-xs text-[var(--foreground-muted)]">
                      {fee.date}{fee.reason ? ` · ${fee.reason}` : ""}
                    </span>
                  </span>
                  <DeleteButton onClick={() => removeLateFee(loan.id, fee.id)} label="Delete late fee" />
                </li>
              ))}
            </ul>
          )}
        </SectionShell>

        {/* EMI holidays */}
        <SectionShell icon={CalendarOff} title="EMI holidays" hint="Skip the EMI for a month (interest still accrues).">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <DatePicker value={holidayDate} onChange={setHolidayDate} placeholder="Month to skip" />
            <button type="button" onClick={() => addEmiHoliday(loan.id, holidayDate)} className="btn-secondary whitespace-nowrap">
              <Plus size={15} /> Add
            </button>
          </div>
          {sortedHolidays.length === 0 ? (
            <EmptyRow text="No EMI holidays set." />
          ) : (
            <ul className="space-y-2">
              {sortedHolidays.map((date) => (
                <li key={date} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                  <span className="font-medium">{date}</span>
                  <DeleteButton onClick={() => removeEmiHoliday(loan.id, date)} label="Delete EMI holiday" />
                </li>
              ))}
            </ul>
          )}
        </SectionShell>

        {/* Missed EMIs */}
        <SectionShell icon={TriangleAlert} title="Missed EMIs" hint="Mark a month's EMI as missed / overdue.">
          <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
            <DatePicker value={missedDate} onChange={setMissedDate} placeholder="Missed month" />
            <button type="button" onClick={() => addMissedEmi(loan.id, missedDate)} className="btn-secondary whitespace-nowrap">
              <Plus size={15} /> Add
            </button>
          </div>
          {sortedMissed.length === 0 ? (
            <EmptyRow text="No missed EMIs flagged." />
          ) : (
            <ul className="space-y-2">
              {sortedMissed.map((date) => (
                <li key={date} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                  <span className="font-medium">{date}</span>
                  <DeleteButton onClick={() => removeMissedEmi(loan.id, date)} label="Delete missed EMI" />
                </li>
              ))}
            </ul>
          )}
        </SectionShell>
      </div>

      {/* Part-payments (recorded via the simulator; managed here) */}
      <SectionShell icon={Wallet} title="Part-payments" hint="Added from the Part Payment planner — remove any here.">
        {sortedPartPayments.length === 0 ? (
          <EmptyRow text="No part-payments yet. Plan one from the Part Payment page." />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {sortedPartPayments.map((pp) => (
              <li key={pp.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">{money(pp.amount)}</span>
                  <span className="ml-2 text-xs text-[var(--foreground-muted)]">
                    {pp.date} · {pp.recastMode === "reduce_tenure" ? "reduce tenure" : "reduce EMI"}
                  </span>
                </span>
                <DeleteButton onClick={() => removePartPayment(loan.id, pp.id)} label="Delete part-payment" />
              </li>
            ))}
          </ul>
        )}
      </SectionShell>
    </section>
  );
}
