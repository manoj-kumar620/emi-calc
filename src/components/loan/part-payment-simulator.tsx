"use client";

import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Landmark, Sparkles, TrendingDown } from "lucide-react";
import { computeLoan } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { DatePicker } from "@/components/ui/date-picker";

const schema = z.object({
  amount: z
    .number({ message: "Enter an amount" })
    .positive("Must be greater than 0")
    .max(1_00_00_00_000, "Amount too large"),
  date: z.string().min(1, "Pick a date"),
  chargeType: z.enum(["percent", "fixed"]),
  chargeValue: z.number({ message: "Enter a value" }).min(0, "Cannot be negative"),
  recastMode: z.enum(["reduce_emi", "reduce_tenure"]),
});

type FormData = z.infer<typeof schema>;

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <span className="mt-1 block text-xs font-medium text-[var(--danger)]">{msg}</span>;
}

export function PartPaymentSimulator() {
  const loans = useLoanStore((s) => s.loans);
  const selectedLoanId = useLoanStore((s) => s.selectedLoanId);
  const selectLoan = useLoanStore((s) => s.selectLoan);
  const addPartPayment = useLoanStore((s) => s.addPartPayment);

  const loan = useMemo(() => loans.find((l) => l.id === selectedLoanId) ?? loans[0], [loans, selectedLoanId]);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      amount: 50000,
      date: new Date().toISOString().slice(0, 10),
      chargeType: "percent",
      chargeValue: 2,
      recastMode: "reduce_tenure",
    },
  });

  const values = useWatch({ control: form.control }) as FormData;

  // Each loan has its own part-payment charge (set when the loan was added) — load it on loan change.
  const loanId = loan?.id;
  const loanChargeType = loan?.partPaymentChargeType ?? "percent";
  const loanChargeValue = loan?.partPaymentChargeValue ?? 2;
  const { setValue } = form;
  useEffect(() => {
    if (!loanId) return;
    setValue("chargeType", loanChargeType);
    setValue("chargeValue", loanChargeValue);
  }, [loanId, loanChargeType, loanChargeValue, setValue]);

  const projected = useMemo(() => {
    if (!loan) return null;
    return computeLoan({
      ...loan,
      partPayments: [
        ...loan.partPayments,
        {
          id: "preview",
          amount: values.amount || 0,
          date: values.date,
          chargeType: values.chargeType,
          chargeValue: values.chargeValue || 0,
          recastMode: values.recastMode,
        },
      ],
    });
  }, [loan, values.amount, values.date, values.chargeType, values.chargeValue, values.recastMode]);

  const baseline = useMemo(() => (loan ? computeLoan(loan) : null), [loan]);

  const onSubmit = (data: FormData) => {
    if (!loan) return;
    addPartPayment(loan.id, data);
    form.reset({ ...data, amount: 0 });
  };

  if (!loan || !projected || !baseline) {
    return (
      <div className="card-elevated border-dashed p-6 text-sm text-[var(--foreground-muted)]">
        Create a loan first to simulate part-payments.
      </div>
    );
  }

  const interestSaved = baseline.totalInterest - projected.totalInterest;
  const monthsSaved = baseline.schedule.length - projected.schedule.length;
  const outstandingNow = baseline.outstandingPrincipal;
  const outstandingAfter = Math.max(outstandingNow - (values.amount || 0), 0);

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <section className="card-elevated p-5 md:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Strategy</p>
            <h2 className="mt-1 text-lg font-semibold">Plan a part-payment</h2>
          </div>
          <label className="w-full text-sm font-medium sm:w-auto">
            <span className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Loan</span>
            <select value={loan.id} onChange={(e) => selectLoan(e.target.value)} className="input-base mt-1 w-full sm:min-w-48">
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Amount (₹)
            <input type="number" className="input-base mt-1.5" {...form.register("amount", { valueAsNumber: true })} />
            <FieldError msg={form.formState.errors.amount?.message} />
          </label>
          <div className="block text-sm font-medium">
            Payment date
            <Controller
              control={form.control}
              name="date"
              render={({ field }) => (
                <DatePicker className="mt-1.5" value={field.value} onChange={field.onChange} placeholder="Pick a date" />
              )}
            />
            <FieldError msg={form.formState.errors.date?.message} />
          </div>
          <label className="block text-sm font-medium">
            Charge type
            <select className="input-base mt-1.5" {...form.register("chargeType")}>
              <option value="percent">Percent of payment</option>
              <option value="fixed">Fixed fee</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Charge value
            <input type="number" step="0.01" className="input-base mt-1.5" {...form.register("chargeValue", { valueAsNumber: true })} />
            <FieldError msg={form.formState.errors.chargeValue?.message} />
          </label>
          <div className="sm:col-span-2">
            <p className="text-sm font-medium">Recast mode</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["reduce_tenure", "reduce_emi"] as const).map((mode) => {
                const active = values.recastMode === mode;
                return (
                  <label
                    key={mode}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm transition ${
                      active
                        ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]"
                    }`}
                  >
                    <input type="radio" value={mode} className="sr-only" {...form.register("recastMode")} />
                    <span className="block font-medium capitalize">{mode === "reduce_tenure" ? "Reduce tenure" : "Reduce EMI"}</span>
                    <span className="mt-0.5 block text-xs text-[var(--foreground-muted)]">
                      {mode === "reduce_tenure" ? "Keep EMI same, finish earlier" : "Keep tenure, smaller EMI"}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
            <button type="submit" className="btn-primary">
              <CheckCircle2 size={16} /> Apply part-payment
            </button>
            <span className="text-xs text-[var(--foreground-muted)]">Saved part-payments persist on this loan.</span>
          </div>
        </form>
      </section>

      <section className="card-elevated p-5 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Impact preview</p>
            <h3 className="mt-1 text-lg font-semibold">If you do this today</h3>
          </div>
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]">
            <Sparkles size={16} />
          </span>
        </div>

        <div className="mt-4 rounded-2xl gradient-brand p-4 text-white shadow-md">
          <p className="text-xs uppercase tracking-wider opacity-80">Lifetime interest saved</p>
          <p className="mt-1 text-3xl font-semibold">{money(Math.max(0, interestSaved))}</p>
          <p className="mt-1 text-xs opacity-80">
            {monthsSaved > 0 ? `${monthsSaved} months earlier payoff` : "Lower monthly EMI"}
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Revised EMI</p>
            <p className="mt-1 text-lg font-semibold">{money(projected.emi)}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Revised tenure</p>
            <p className="mt-1 text-lg font-semibold">{projected.schedule.length} mo</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Foreclosure benefit</p>
            <p className="mt-1 text-lg font-semibold">{money(projected.foreclosureSavings)}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex items-center gap-2">
            <TrendingDown size={16} className="text-emerald-500" />
            <div>
              <p className="text-xs text-[var(--foreground-muted)]">Interest -</p>
              <p className="text-sm font-semibold">{money(Math.max(0, interestSaved))}</p>
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
          <div className="flex items-center gap-2 text-xs text-[var(--foreground-muted)]">
            <Landmark size={14} className="text-[var(--brand)]" /> Outstanding principal
          </div>
          <div className="mt-2 flex items-center justify-between gap-3 text-sm">
            <span className="text-[var(--foreground-muted)]">Now {money(outstandingNow)}</span>
            <span className="font-semibold">After payment {money(outstandingAfter)}</span>
          </div>
        </div>
      </section>
    </div>
  );
}
