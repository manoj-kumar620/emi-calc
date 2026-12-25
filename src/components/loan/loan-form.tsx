"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, IndianRupee, Save, Wallet } from "lucide-react";
import { calculateEmi } from "@/lib/loan-engine";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { DatePicker } from "@/components/ui/date-picker";
import { Loan, LoanType } from "@/types/loan";

const schema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(60, "Keep it short"),
  loanType: z.enum(["home", "personal", "car", "education", "business", "other"]),
  principal: z
    .number({ message: "Enter a valid amount" })
    .positive("Must be greater than 0")
    .max(1_00_00_00_000, "Amount too large"),
  annualRate: z
    .number({ message: "Enter a valid rate" })
    .min(0, "Must be 0 or more")
    .max(45, "Rate seems unrealistic"),
  tenureMonths: z
    .number({ message: "Enter tenure in months" })
    .int("Whole months only")
    .positive("Must be greater than 0")
    .max(600, "Max 50 years"),
  startDate: z.string().min(1, "Pick a start date"),
  emiDebitDay: z
    .number({ message: "Enter a day" })
    .int("Whole number only")
    .min(1, "Day must be 1-28")
    .max(28, "Day must be 1-28"),
  processingFees: z
    .number({ message: "Enter a valid amount" })
    .min(0, "Cannot be negative")
    .max(1_00_00_000, "Too high"),
  foreclosureChargePct: z
    .number({ message: "Enter a percentage" })
    .min(0, "Cannot be negative")
    .max(10, "Max 10%"),
  partPaymentChargeType: z.enum(["percent", "fixed"]),
  partPaymentChargeValue: z.number({ message: "Enter a value" }).min(0, "Cannot be negative"),
  interestKind: z.enum(["fixed", "floating"]),
});

type FormData = z.infer<typeof schema>;

const loanTypes: { value: LoanType; label: string }[] = [
  { value: "home", label: "Home" },
  { value: "personal", label: "Personal" },
  { value: "car", label: "Car" },
  { value: "education", label: "Education" },
  { value: "business", label: "Business" },
  { value: "other", label: "Other" },
];

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <span className="mt-1 block text-xs font-medium text-[var(--danger)]">{msg}</span>;
}

export function LoanForm({ loan }: { loan?: Loan }) {
  const addLoan = useLoanStore((s) => s.addLoan);
  const updateLoan = useLoanStore((s) => s.updateLoan);
  const router = useRouter();
  const isEdit = Boolean(loan);
  const [savedName, setSavedName] = useState<string | null>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: loan
      ? {
          name: loan.name,
          loanType: loan.loanType,
          principal: loan.principal,
          annualRate: loan.annualRate,
          tenureMonths: loan.tenureMonths,
          startDate: loan.startDate,
          emiDebitDay: loan.emiDebitDay,
          processingFees: loan.processingFees,
          foreclosureChargePct: loan.foreclosureChargePct ?? 2,
          partPaymentChargeType: loan.partPaymentChargeType ?? "percent",
          partPaymentChargeValue: loan.partPaymentChargeValue ?? 2,
          interestKind: loan.interestKind,
        }
      : {
          name: "Home Loan",
          loanType: "home",
          principal: 1000000,
          annualRate: 9,
          tenureMonths: 120,
          startDate: new Date().toISOString().slice(0, 10),
          emiDebitDay: 5,
          processingFees: 0,
          foreclosureChargePct: 2,
          partPaymentChargeType: "percent",
          partPaymentChargeValue: 2,
          interestKind: "fixed",
        },
  });

  const values = useWatch({ control: form.control }) as FormData;
  const summary = useMemo(() => {
    const emi = calculateEmi(values.principal ?? 0, values.annualRate ?? 0, values.tenureMonths ?? 0);
    const totalRepayment = emi * (values.tenureMonths ?? 0) + (values.processingFees ?? 0);
    const totalInterest = totalRepayment - (values.principal ?? 0);
    return { emi, totalRepayment, totalInterest };
  }, [values.principal, values.annualRate, values.tenureMonths, values.processingFees]);

  const onSubmit = (data: FormData) => {
    if (isEdit && loan) {
      // Only patch the form fields — keep part-payments, rate changes, late fees etc. intact.
      updateLoan(loan.id, data);
      setSavedName(data.name);
      router.push(`/loan/${loan.id}`);
      return;
    }

    addLoan({
      ...data,
      partPayments: [],
      lateFees: [],
      rateChanges: [],
      emiHolidays: [],
      missedEmiDates: [],
    });
    setSavedName(data.name);
    form.reset({ ...data, name: `${data.name}` });
    setTimeout(() => setSavedName(null), 3500);
  };

  const errors = form.formState.errors;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
      <form onSubmit={form.handleSubmit(onSubmit)} className="card-elevated space-y-5 p-5 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{isEdit ? "Edit loan details" : "Loan details"}</h2>
            <p className="text-xs text-[var(--foreground-muted)]">
              {isEdit ? "Update any field and save your changes." : "All amounts in INR. Auto-saves on submit."}
            </p>
          </div>
          {savedName && (
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 size={14} />
              {savedName} {isEdit ? "updated" : "saved"}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Loan name
            <input className="input-base mt-1.5" placeholder="e.g. Primary home loan" {...form.register("name")} />
            <FieldError msg={errors.name?.message} />
          </label>

          <label className="block text-sm font-medium">
            Loan type
            <select className="input-base mt-1.5" {...form.register("loanType")}>
              {loanTypes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            Principal (₹)
            <div className="relative mt-1.5">
              <IndianRupee size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground-muted)]" />
              <input type="number" className="input-base pl-8!" placeholder="1000000" {...form.register("principal", { valueAsNumber: true })} />
            </div>
            <FieldError msg={errors.principal?.message} />
          </label>

          <label className="block text-sm font-medium">
            Annual interest %
            <input type="number" step="0.01" className="input-base mt-1.5" placeholder="9.0" {...form.register("annualRate", { valueAsNumber: true })} />
            <FieldError msg={errors.annualRate?.message} />
          </label>

          <label className="block text-sm font-medium">
            Tenure (months)
            <input type="number" className="input-base mt-1.5" placeholder="120" {...form.register("tenureMonths", { valueAsNumber: true })} />
            <FieldError msg={errors.tenureMonths?.message} />
          </label>

          <div className="block text-sm font-medium">
            Start date
            <Controller
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <DatePicker className="mt-1.5" value={field.value} onChange={field.onChange} placeholder="Pick a start date" />
              )}
            />
            <FieldError msg={errors.startDate?.message} />
          </div>

          <label className="block text-sm font-medium">
            EMI debit day
            <input type="number" min={1} max={28} className="input-base mt-1.5" placeholder="5" {...form.register("emiDebitDay", { valueAsNumber: true })} />
            <FieldError msg={errors.emiDebitDay?.message} />
          </label>

          <label className="block text-sm font-medium">
            Processing fees (₹)
            <input type="number" className="input-base mt-1.5" placeholder="0" {...form.register("processingFees", { valueAsNumber: true })} />
            <FieldError msg={errors.processingFees?.message} />
          </label>

          <label className="block text-sm font-medium">
            Foreclosure charge (%)
            <input type="number" step="0.1" className="input-base mt-1.5" placeholder="2" {...form.register("foreclosureChargePct", { valueAsNumber: true })} />
            <FieldError msg={errors.foreclosureChargePct?.message} />
          </label>

          <label className="block text-sm font-medium">
            Part-payment charge type
            <select className="input-base mt-1.5" {...form.register("partPaymentChargeType")}>
              <option value="percent">Percent of payment</option>
              <option value="fixed">Fixed fee</option>
            </select>
          </label>

          <label className="block text-sm font-medium">
            Part-payment charge value
            <input type="number" step="0.01" className="input-base mt-1.5" placeholder="2" {...form.register("partPaymentChargeValue", { valueAsNumber: true })} />
            <FieldError msg={errors.partPaymentChargeValue?.message} />
          </label>

          <label className="block text-sm font-medium sm:col-span-2">
            Interest type
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["fixed", "floating"] as const).map((kind) => {
                const active = values.interestKind === kind;
                return (
                  <label
                    key={kind}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-sm capitalize transition ${
                      active
                        ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]"
                    }`}
                  >
                    <input type="radio" value={kind} className="sr-only" {...form.register("interestKind")} />
                    {kind}
                  </label>
                );
              })}
            </div>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
          <button type="submit" disabled={form.formState.isSubmitting} className="btn-primary">
            {isEdit ? <Save size={16} /> : <Wallet size={16} />}
            {form.formState.isSubmitting ? "Saving…" : isEdit ? "Update loan" : "Save loan"}
          </button>
          <button
            type="button"
            onClick={() => (isEdit && loan ? router.push(`/loan/${loan.id}`) : form.reset())}
            className="btn-ghost"
          >
            {isEdit ? "Cancel" : "Reset form"}
          </button>
          {Object.keys(errors).length > 0 && (
            <span className="text-xs font-medium text-[var(--danger)]">Fix highlighted fields above.</span>
          )}
        </div>
      </form>

      <section className="card-elevated space-y-4 p-5 md:p-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Live preview</p>
          <h3 className="mt-1 text-lg font-semibold">Instant calculation</h3>
        </div>

        <div className="rounded-2xl gradient-brand p-4 text-white shadow-md">
          <p className="text-xs uppercase tracking-wider opacity-80">Monthly EMI</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{money(summary.emi)}</p>
          <p className="mt-1 text-xs opacity-80">For {values.tenureMonths || 0} months @ {values.annualRate || 0}%</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Total interest</p>
            <p className="mt-1 text-lg font-semibold">{money(summary.totalInterest)}</p>
          </div>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Total repayment</p>
            <p className="mt-1 text-lg font-semibold">{money(summary.totalRepayment)}</p>
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-[var(--border)] p-3 text-xs text-[var(--foreground-muted)]">
          Tip: A small drop in interest rate or a one-time part-payment can save several lakhs over the loan&apos;s life.
        </div>
      </section>
    </div>
  );
}
