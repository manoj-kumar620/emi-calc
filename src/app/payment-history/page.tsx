"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, CalendarClock, CheckCircle2, History, Plus, Receipt, Trash2 } from "lucide-react";
import { money } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";
import { DatePicker } from "@/components/ui/date-picker";
import { Payment, PaymentMethod, PaymentType } from "@/types/loan";

const paymentTypes: { value: PaymentType; label: string }[] = [
  { value: "emi", label: "EMI" },
  { value: "part-payment", label: "Part-payment" },
  { value: "late-fee", label: "Late fee" },
  { value: "prepayment-charge", label: "Prepayment charge" },
  { value: "processing-fee", label: "Processing fee" },
  { value: "other", label: "Other" },
];

const paymentMethods: { value: PaymentMethod; label: string }[] = [
  { value: "auto-debit", label: "Auto-debit" },
  { value: "upi", label: "UPI" },
  { value: "neft", label: "NEFT" },
  { value: "imps", label: "IMPS" },
  { value: "card", label: "Card" },
  { value: "cheque", label: "Cheque" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

const schema = z.object({
  loanId: z.string().min(1, "Select a loan"),
  date: z.string().min(1, "Pick a date"),
  amount: z.number({ message: "Enter an amount" }).positive("Must be greater than 0"),
  type: z.enum(["emi", "part-payment", "late-fee", "processing-fee", "prepayment-charge", "other"]),
  method: z.enum(["auto-debit", "upi", "neft", "imps", "cash", "cheque", "card", "other"]),
  reference: z.string().max(40).optional().or(z.literal("")),
  note: z.string().max(200).optional().or(z.literal("")),
  emiMonthIndex: z.number().int().positive().optional(),
});

type FormData = z.infer<typeof schema>;

const typeChipClass: Record<PaymentType, string> = {
  emi: "chip-brand",
  "part-payment": "chip-success",
  "late-fee": "chip-danger",
  "prepayment-charge": "chip-warning",
  "processing-fee": "chip-warning",
  other: "chip",
};

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <span className="mt-1 block text-xs font-medium text-[var(--danger)]">{msg}</span>;
}

function PaymentHistoryInner() {
  const loans = useLoanStore((s) => s.loans);
  const payments = useLoanStore((s) => s.payments ?? []);
  const addPayment = useLoanStore((s) => s.addPayment);
  const removePayment = useLoanStore((s) => s.removePayment);
  const params = useSearchParams();

  const [status, setStatus] = useState<string | null>(null);
  const [filterLoan, setFilterLoan] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      loanId: loans[0]?.id ?? "",
      date: new Date().toISOString().slice(0, 10),
      amount: 0,
      type: "emi",
      method: "auto-debit",
      reference: "",
      note: "",
    },
  });

  useEffect(() => {
    if (!form.getValues("loanId") && loans[0]) {
      form.setValue("loanId", loans[0].id);
    }
  }, [loans, form]);

  useEffect(() => {
    const loanId = params.get("loanId");
    const amount = params.get("amount");
    const date = params.get("date");
    const monthIndex = params.get("monthIndex");
    const type = params.get("type") as PaymentType | null;
    if (loanId && loans.some((l) => l.id === loanId)) form.setValue("loanId", loanId);
    if (amount && !Number.isNaN(Number(amount))) form.setValue("amount", Number(amount));
    if (date) form.setValue("date", date);
    if (monthIndex && !Number.isNaN(Number(monthIndex))) form.setValue("emiMonthIndex", Number(monthIndex));
    if (type) form.setValue("type", type);
  }, [params, loans, form]);

  useEffect(() => {
    if (!status) return;
    const id = window.setTimeout(() => setStatus(null), 2500);
    return () => window.clearTimeout(id);
  }, [status]);

  const onSubmit = (data: FormData) => {
    addPayment({
      loanId: data.loanId,
      date: data.date,
      amount: data.amount,
      type: data.type,
      method: data.method,
      emiMonthIndex: data.emiMonthIndex,
      reference: data.reference || undefined,
      note: data.note || undefined,
    });
    setStatus("Payment logged");
    form.reset({
      ...data,
      amount: 0,
      reference: "",
      note: "",
      emiMonthIndex: undefined,
    });
  };

  const filtered = useMemo(() => {
    return payments
      .filter((p) => (filterLoan === "all" ? true : p.loanId === filterLoan))
      .filter((p) => (filterType === "all" ? true : p.type === filterType))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [payments, filterLoan, filterType]);

  const grouped = useMemo(() => {
    const map = new Map<string, Payment[]>();
    for (const p of filtered) {
      const key = p.date.slice(0, 7);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const stats = useMemo(() => {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const yearKey = String(now.getFullYear());
    let monthTotal = 0;
    let ytdTotal = 0;
    let lifetime = 0;
    let emiCount = 0;
    for (const p of payments) {
      lifetime += p.amount;
      if (p.date.startsWith(monthKey)) monthTotal += p.amount;
      if (p.date.startsWith(yearKey)) ytdTotal += p.amount;
      if (p.type === "emi") emiCount += 1;
    }
    return { monthTotal, ytdTotal, lifetime, emiCount };
  }, [payments]);

  const loanName = (id: string) => loans.find((l) => l.id === id)?.name ?? "Unknown loan";

  if (loans.length === 0) {
    return (
      <div className="card-elevated flex flex-col items-start gap-3 border-dashed p-6">
        <History size={22} className="text-[var(--brand)]" />
        <div>
          <h2 className="text-lg font-semibold">No loans yet</h2>
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">Add a loan first, then log payments here to track every rupee.</p>
        </div>
        <Link href="/add-loan" className="btn-primary">
          <Plus size={15} /> Add loan
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative">
          <span className="chip chip-brand">Ledger</span>
          <h1 className="mt-3 text-2xl font-semibold">Payment History</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-muted)]">
            Log EMI payments, part-payments and fees you&apos;ve actually made. Saved to your account.
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">This month</p>
          <p className="mt-1 text-xl font-semibold">{money(stats.monthTotal)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">This year</p>
          <p className="mt-1 text-xl font-semibold">{money(stats.ytdTotal)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">Lifetime paid</p>
          <p className="mt-1 text-xl font-semibold">{money(stats.lifetime)}</p>
        </div>
        <div className="card-elevated p-4">
          <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">EMIs paid</p>
          <p className="mt-1 text-xl font-semibold">{stats.emiCount}</p>
        </div>
      </section>

      <section className="card-elevated p-5 md:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Log a payment</h2>
            <p className="text-xs text-[var(--foreground-muted)]">Record an actual transaction against any loan.</p>
          </div>
          {status && (
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 size={14} /> {status}
            </div>
          )}
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-sm font-medium">
            Loan
            <select className="input-base mt-1.5" {...form.register("loanId")}>
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <FieldError msg={form.formState.errors.loanId?.message} />
          </label>

          <div className="block text-sm font-medium">
            Date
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
            Amount (₹)
            <input type="number" step="0.01" className="input-base mt-1.5" {...form.register("amount", { valueAsNumber: true })} />
            <FieldError msg={form.formState.errors.amount?.message} />
          </label>

          <label className="block text-sm font-medium">
            Type
            <select className="input-base mt-1.5" {...form.register("type")}>
              {paymentTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            Method
            <select className="input-base mt-1.5" {...form.register("method")}>
              {paymentMethods.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium">
            Reference (optional)
            <input className="input-base mt-1.5" placeholder="UTR / cheque #" {...form.register("reference")} />
          </label>

          <label className="block text-sm font-medium sm:col-span-2 lg:col-span-3">
            Note (optional)
            <input className="input-base mt-1.5" placeholder="e.g. Salary credit, festival bonus" {...form.register("note")} />
          </label>

          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
            <button type="submit" className="btn-primary">
              <Plus size={15} /> Log payment
            </button>
            <button type="button" onClick={() => form.reset()} className="btn-ghost">Reset</button>
          </div>
        </form>
      </section>

      <section className="card-elevated p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">All payments</h2>
            <p className="text-xs text-[var(--foreground-muted)]">{filtered.length} entries</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-[var(--foreground-muted)]">
              Loan
              <select value={filterLoan} onChange={(e) => setFilterLoan(e.target.value)} className="input-base ml-2 inline-block w-auto py-1.5 text-sm">
                <option value="all">All loans</option>
                {loans.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-[var(--foreground-muted)]">
              Type
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="input-base ml-2 inline-block w-auto py-1.5 text-sm">
                <option value="all">All types</option>
                {paymentTypes.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--foreground-muted)]">
            <Receipt size={24} className="text-[var(--brand)]" />
            <p>No payments match the current filter.</p>
            <p className="text-xs">Log one above or change the filter.</p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {grouped.map(([monthKey, items]) => {
              const monthTotal = items.reduce((s, p) => s + p.amount, 0);
              const monthLabel = new Date(`${monthKey}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
              return (
                <div key={monthKey}>
                  <div className="mb-2 flex items-center justify-between border-b border-[var(--border)] pb-2">
                    <p className="text-sm font-semibold">{monthLabel}</p>
                    <p className="text-xs text-[var(--foreground-muted)]">
                      {items.length} payment{items.length > 1 ? "s" : ""} · {money(monthTotal)}
                    </p>
                  </div>
                  <ul className="grid gap-2 lg:grid-cols-2">
                    {items.map((p) => (
                      <li
                        key={p.id}
                        className="group flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition hover:border-[var(--brand)]"
                      >
                        <div className="flex flex-1 items-start gap-3">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-muted)] text-[var(--foreground-muted)]">
                            {p.type === "emi" ? <CalendarClock size={15} /> : <Banknote size={15} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold leading-tight">{loanName(p.loanId)}</p>
                              <span className={`chip ${typeChipClass[p.type]}`}>{paymentTypes.find((t) => t.value === p.type)?.label ?? p.type}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
                              {p.date} · {paymentMethods.find((m) => m.value === p.method)?.label ?? p.method}
                              {p.emiMonthIndex ? ` · EMI #${p.emiMonthIndex}` : ""}
                              {p.reference ? ` · Ref ${p.reference}` : ""}
                            </p>
                            {p.note && <p className="mt-1 truncate text-xs text-[var(--foreground-muted)]">{p.note}</p>}
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <p className="text-right text-sm font-semibold">{money(p.amount)}</p>
                          <button
                            type="button"
                            onClick={() => removePayment(p.id)}
                            className="rounded-lg p-1.5 text-[var(--foreground-muted)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                            aria-label="Delete payment"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function PaymentHistoryPage() {
  return (
    <Suspense fallback={null}>
      <PaymentHistoryInner />
    </Suspense>
  );
}
