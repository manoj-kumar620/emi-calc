import { PartPaymentSimulator } from "@/components/loan/part-payment-simulator";

export default function PartPaymentPage() {
  return (
    <div className="space-y-5">
      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative">
          <span className="chip chip-brand">What-if</span>
          <h1 className="mt-3 text-2xl font-semibold">Part Payment Simulator</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-muted)]">
            See exactly how a lump-sum payment shrinks your interest, tenure or EMI — before you make the move.
          </p>
        </div>
      </section>
      <PartPaymentSimulator />
    </div>
  );
}
