import { ComparisonPanel } from "@/components/loan/comparison-panel";

export default function ComparisonPage() {
  return (
    <div className="space-y-5">
      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative">
          <span className="chip chip-brand">Compare</span>
          <h1 className="mt-3 text-2xl font-semibold">Side-by-side scenarios</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-muted)]">
            Pit your current loan against a refinanced rate, a different tenure, or a one-time part-payment. See savings instantly.
          </p>
        </div>
      </section>
      <ComparisonPanel />
    </div>
  );
}
