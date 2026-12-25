"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUp,
  Bell,
  Calculator,
  ChartLine,
  FileSpreadsheet,
  Gauge,
  History,
  Landmark,
  ListChecks,
  Lock,
  Percent,
  Scale,
  Sparkles,
  TrendingDown,
  Wallet,
} from "lucide-react";
import { calculateEmi } from "@/lib/loan-engine";
import { CURRENCIES, money } from "@/lib/format";
import { FAQ, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

/* ---------- helpers ---------- */

/** Fades + slides children in the first time they scroll into view. */
function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`lp-reveal ${shown ? "lp-in" : ""} ${className}`}>
      {children}
    </div>
  );
}

/** Counts up to `value` once on mount. */
function CountUp({ value, format, active = true }: { value: number; format: (n: number) => string; active?: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / 1600, 1);
      setN(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, active]);
  return <>{format(n)}</>;
}

const gradientText = "bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-300 bg-clip-text text-transparent";

/** Smooth-scrolls to a section without touching the URL (no #hash). */
function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  if (el.dataset.flash) {
    el.classList.remove("lp-flash");
    void el.offsetWidth; // restart the animation if it was already flashing
    el.classList.add("lp-flash");
  }
}

/** "#section" links scroll smoothly and leave the URL alone; anything else is a normal link. */
function NavLink({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) {
  if (to.startsWith("#")) {
    return (
      <a
        href={to}
        className={className}
        onClick={(e) => {
          e.preventDefault();
          scrollToId(to.slice(1));
        }}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={to} className={className}>
      {children}
    </Link>
  );
}

/* ---------- sections ---------- */

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-[#05080a]/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-5">
        <Link href="/" className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-white shadow-lg shadow-emerald-500/20">
            <Wallet size={18} />
          </span>
          <span className="text-base font-semibold tracking-tight">EMI Pilot</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-white/60 md:flex">
          <NavLink to="#features" className="transition hover:text-white">Features</NavLink>
          <NavLink to="#calculator" className="transition hover:text-white">Calculator</NavLink>
          <NavLink to="#how" className="transition hover:text-white">How it works</NavLink>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm text-white/70 transition hover:text-white sm:inline-block">
            Sign in
          </Link>
          <Link
            href="/login?mode=register"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-200"
          >
            Get started <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </header>
  );
}

function DashboardMock() {
  const bars = [38, 52, 44, 66, 58, 78, 70, 92];
  return (
    <div className="lp-bob relative mx-auto w-full max-w-3xl">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-gradient-to-tr from-emerald-500/30 via-sky-500/20 to-violet-500/30 blur-3xl" />
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0b1114]/90 p-4 shadow-2xl shadow-black/60 backdrop-blur sm:p-6">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-3 rounded-md bg-white/5 px-3 py-0.5 text-[11px] text-white/40">emipilot.app / dashboard</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { k: "Principal", v: 1700000, c: "text-white" },
            { k: "EMI", v: 29108, c: "text-amber-300" },
            { k: "Outstanding", v: 1483579, c: "text-rose-300" },
            { k: "Interest saved", v: 42887, c: "text-emerald-300" },
          ].map((s) => (
            <div key={s.k} className="rounded-2xl border border-white/5 bg-white/[0.03] p-3">
              <p className="text-[10px] uppercase tracking-wider text-white/40">{s.k}</p>
              <p className={`mt-1 text-base font-semibold sm:text-lg ${s.c}`}>
                <CountUp value={s.v} format={(n) => money(Math.round(n))} />
              </p>
            </div>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-[1.5fr_1fr]">
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
            <p className="text-[10px] uppercase tracking-wider text-white/40">Loan payoff timeline</p>
            <svg viewBox="0 0 300 120" className="mt-2 h-32 w-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="lpg" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#1fd1a0" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#1fd1a0" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[30, 60, 90].map((y) => (
                <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="white" strokeOpacity="0.06" />
              ))}
              <path d="M0 14 C80 22 150 56 220 92 S290 112 300 116 L300 120 L0 120Z" fill="url(#lpg)" />
              <path pathLength={1} className="lp-draw" d="M0 14 C80 22 150 56 220 92 S290 112 300 116" fill="none" stroke="#1fd1a0" strokeWidth="2.5" strokeLinecap="round" />
              <path pathLength={1} className="lp-draw" d="M0 112 C80 100 150 70 220 50 S290 40 300 38" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="flex items-center justify-center rounded-2xl border border-white/5 bg-white/[0.03] p-4">
            <div className="relative h-28 w-28">
              <div
                className="h-full w-full rounded-full"
                style={{ background: "conic-gradient(#1fd1a0 0 70%, #fbbf24 70% 100%)", mask: "radial-gradient(circle, transparent 54%, #000 55%)", WebkitMask: "radial-gradient(circle, transparent 54%, #000 55%)" }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-semibold">30%</span>
                <span className="text-[10px] text-white/40">interest</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 flex h-16 items-end gap-1.5 rounded-2xl border border-white/5 bg-white/[0.03] p-3">
          {bars.map((h, i) => (
            <div
              key={i}
              className="lp-bar flex-1 rounded-t bg-gradient-to-t from-emerald-500/30 to-emerald-300"
              style={{ height: `${h}%`, animationDelay: `${1 + i * 0.08}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function Hero() {
  const words = ["Take", "control", "of", "every"];
  return (
    <section className="relative overflow-hidden px-5 pb-24 pt-36 sm:pt-44">
      {/* aurora + grid */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-10 h-[28rem] w-[28rem] rounded-full bg-emerald-500/25 blur-[110px]" style={{ animation: "lp-float 14s ease-in-out infinite" }} />
        <div className="absolute -right-24 top-32 h-[26rem] w-[26rem] rounded-full bg-sky-500/20 blur-[110px]" style={{ animation: "lp-float 18s ease-in-out infinite reverse" }} />
        <div className="absolute left-1/3 top-[28rem] h-80 w-80 rounded-full bg-violet-500/20 blur-[110px]" style={{ animation: "lp-float 22s ease-in-out infinite" }} />
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, #000 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, #000 30%, transparent 75%)",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-4xl text-center">
        <div className="lp-rise inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-white/70 backdrop-blur">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400" style={{ animation: "lp-pulse-ring 1.8s infinite" }} />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <Sparkles size={13} className="text-emerald-300" /> Smart loan planning, built for India
        </div>

        <h1 className="mt-7 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">
          {words.map((w, i) => (
            <span key={w} className="lp-rise mr-[0.25em] inline-block" style={{ animationDelay: `${0.1 + i * 0.1}s` }}>
              {w}
            </span>
          ))}
          <br />
          <span className="lp-rise lp-shimmer inline-block" style={{ animationDelay: "0.55s" }}>
            rupee of your loan.
          </span>
        </h1>

        <p className="lp-rise mx-auto mt-7 max-w-2xl text-lg text-white/60" style={{ animationDelay: "0.75s" }}>
          Track every EMI, see exactly how a part-payment shrinks your interest, and know your foreclosure number — all in one
          private dashboard that is yours alone.
        </p>

        <div className="lp-rise mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row" style={{ animationDelay: "0.9s" }}>
          <Link
            href="/login?mode=register"
            className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 px-7 py-3.5 text-sm font-semibold text-black shadow-lg shadow-emerald-500/30 transition hover:shadow-emerald-400/50"
          >
            Create your free account
            <ArrowRight size={16} className="transition group-hover:translate-x-1" />
          </Link>
          <NavLink to="#calculator" className="rounded-full border border-white/15 px-7 py-3.5 text-sm font-medium text-white/80 transition hover:border-white/40 hover:text-white">
            Try the calculator
          </NavLink>
        </div>
      </div>

      <div className="lp-rise relative mx-auto mt-20 max-w-5xl" style={{ animationDelay: "1.05s" }}>
        <DashboardMock />
      </div>
    </section>
  );
}

type Pill = { icon: typeof Bell; label: string; tone: string };

const ROW_A: Pill[] = [
  { icon: ListChecks, label: "EMI schedule", tone: "text-emerald-300 bg-emerald-400/10 ring-emerald-400/20" },
  { icon: Calculator, label: "Part-payment simulator", tone: "text-sky-300 bg-sky-400/10 ring-sky-400/20" },
  { icon: Landmark, label: "Foreclosure math", tone: "text-amber-300 bg-amber-400/10 ring-amber-400/20" },
  { icon: Gauge, label: "Credit health", tone: "text-violet-300 bg-violet-400/10 ring-violet-400/20" },
  { icon: Percent, label: "Rate-change events", tone: "text-rose-300 bg-rose-400/10 ring-rose-400/20" },
];
const ROW_B: Pill[] = [
  { icon: TrendingDown, label: "Interest forecast", tone: "text-emerald-300 bg-emerald-400/10 ring-emerald-400/20" },
  { icon: FileSpreadsheet, label: "Excel & PDF reports", tone: "text-sky-300 bg-sky-400/10 ring-sky-400/20" },
  { icon: History, label: "Payment history", tone: "text-amber-300 bg-amber-400/10 ring-amber-400/20" },
  { icon: Scale, label: "Loan comparison", tone: "text-violet-300 bg-violet-400/10 ring-violet-400/20" },
  { icon: Bell, label: "Smart alerts", tone: "text-rose-300 bg-rose-400/10 ring-rose-400/20" },
];

const STATS = [
  { icon: Sparkles, to: 10, suffix: "+", title: "Loan planning tools", text: "Schedule, simulator, foreclosure, forecasts and more", tone: "text-emerald-300 bg-emerald-400/10 ring-emerald-400/25" },
  { icon: Lock, to: 100, suffix: "%", title: "Private to you", text: "Every account sees only its own loans", tone: "text-sky-300 bg-sky-400/10 ring-sky-400/25" },
  { icon: FileSpreadsheet, to: 3, suffix: "", title: "Export formats", text: "Excel, PDF and a full JSON backup", tone: "text-amber-300 bg-amber-400/10 ring-amber-400/25" },
  { icon: Wallet, to: CURRENCIES.length, suffix: "", title: "Currencies", text: "INR, USD, EUR, GBP and more", tone: "text-violet-300 bg-violet-400/10 ring-violet-400/25" },
];

function StatsStrip() {
  const [ref, shown] = useShown<HTMLDivElement>();
  return (
    <div ref={ref} className="mx-auto mt-14 grid max-w-5xl gap-4 px-5 sm:grid-cols-2 lg:grid-cols-4">
      {STATS.map((s, i) => {
        const Icon = s.icon;
        return (
          <div
            key={s.title}
            className="lp-card group overflow-hidden rounded-2xl p-5"
            style={{ opacity: shown ? 1 : 0, transform: shown ? "none" : "translateY(24px)", transition: `opacity 0.7s ${i * 120}ms, transform 0.7s ${i * 120}ms, border-color 0.3s` }}
          >
            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent opacity-0 transition group-hover:opacity-100" />
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 transition group-hover:scale-110 ${s.tone}`}>
              <Icon size={18} />
            </span>
            <p className={`mt-4 text-4xl font-semibold tracking-tight ${gradientText}`}>
              <CountUp value={s.to} active={shown} format={(n) => `${Math.round(n)}${s.suffix}`} />
            </p>
            <p className="mt-1 text-sm font-medium text-white/85">{s.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-white/45">{s.text}</p>
          </div>
        );
      })}
    </div>
  );
}

function MarqueeRow({ items, reverse = false, duration = 40 }: { items: Pill[]; reverse?: boolean; duration?: number }) {
  const row = [...items, ...items, ...items, ...items]; // two identical halves so the -50% loop is seamless
  return (
    <div className="group relative overflow-hidden">
      <div
        className="lp-track flex w-max gap-4"
        style={{ animation: `lp-marquee ${duration}s linear infinite ${reverse ? "reverse" : "normal"}` }}
      >
        {row.map((p, i) => {
          const Icon = p.icon;
          return (
            <span
              key={i}
              className="flex items-center gap-3 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] py-2 pl-2 pr-5 text-sm text-white/75 backdrop-blur transition hover:border-emerald-400/40 hover:bg-white/[0.08] hover:text-white"
            >
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full ring-1 ${p.tone}`}>
                <Icon size={15} />
              </span>
              {p.label}
            </span>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-[#05080a] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-[#05080a] to-transparent" />
    </div>
  );
}

function Marquee() {
  return (
    <section className="relative border-y border-white/5 bg-gradient-to-b from-white/[0.03] to-transparent py-14">
      <div className="pointer-events-none absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent" />
      <Reveal className="mx-auto max-w-2xl px-5 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-emerald-300/80">One app, every loan tool</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          Everything a borrower needs, <span className={gradientText}>nothing they don&apos;t</span>
        </h2>
      </Reveal>

      <div className="mt-9 space-y-4">
        <MarqueeRow items={ROW_A} duration={42} />
        <MarqueeRow items={ROW_B} reverse duration={48} />
      </div>

      <StatsStrip />
    </section>
  );
}

const FEATURES = [
  { icon: ChartLine, id: "payoff", title: "Payoff forecasting", text: "See your balance and interest curve month by month, including rate changes and EMI holidays.", span: "md:col-span-2" },
  { icon: Calculator, id: "part-payment", title: "Part-payment simulator", text: "Preview exactly how much interest and time a lump-sum saves — before you pay.", span: "" },
  { icon: Landmark, id: "foreclosure", title: "Foreclosure clarity", text: "Know the exact amount to close today, with your bank's charge applied.", span: "" },
  { icon: Gauge, id: "credit", title: "Credit health score", text: "An easy-to-read score built from your repayment habits, plus a place for your bureau score.", span: "md:col-span-2" },
  { icon: Scale, title: "Compare scenarios", text: "Lower rate or shorter tenure? Put them side by side.", span: "" },
  { icon: Bell, title: "Smart alerts", text: "Upcoming EMIs and overdue reminders, so nothing slips.", span: "" },
  { icon: FileSpreadsheet, title: "Reports & backups", text: "Export Excel or PDF, and keep a full JSON backup.", span: "" },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-16 relative mx-auto max-w-6xl px-5 py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-medium text-emerald-300">Everything in one place</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Built for the questions <span className={gradientText}>borrowers actually ask</span>
        </h2>
      </Reveal>
      <div className="mt-14 grid gap-4 md:grid-cols-4">
        {FEATURES.map((f, i) => {
          const Icon = f.icon;
          return (
            <Reveal key={f.title} delay={i * 70} className={f.span || "md:col-span-1"}>
              <div id={f.id} data-flash="1" className="lp-card h-full scroll-mt-28 overflow-hidden rounded-3xl p-6">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300 ring-1 ring-emerald-400/20">
                  <Icon size={20} />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{f.text}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/** Editable number that stays in sync with its slider; clamps to [min, max] when you leave the field. */
function NumberField({
  value,
  min,
  max,
  prefix,
  suffix,
  group,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  prefix: string;
  suffix: string;
  group: boolean;
  onChange: (n: number) => void;
  label: string;
}) {
  const [draft, setDraft] = useState<string | null>(null); // non-null while the user is typing
  const shown = draft ?? (group ? value.toLocaleString("en-IN") : String(value));

  const onType = (text: string) => {
    const clean = text.replace(/,/g, "");
    if (clean !== "" && !/^\d*\.?\d*$/.test(clean)) return; // digits (and one dot) only
    setDraft(clean);
    const n = Number(clean);
    if (clean !== "" && Number.isFinite(n) && n >= min && n <= max) onChange(n); // live update while valid
  };

  const commit = () => {
    const n = Number(draft);
    if (draft !== null && draft !== "" && Number.isFinite(n)) onChange(Math.min(Math.max(n, min), max));
    setDraft(null);
  };

  return (
    <label className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-base font-semibold transition focus-within:border-emerald-400/60 focus-within:bg-white/[0.07] focus-within:shadow-[0_0_0_4px_rgba(31,209,160,0.12)] hover:border-white/25">
      {prefix && <span className="text-white/50">{prefix}</span>}
      <input
        inputMode="decimal"
        aria-label={label}
        value={shown}
        onFocus={(e) => {
          setDraft(String(value));
          e.target.select();
        }}
        onChange={(e) => onType(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="w-28 bg-transparent text-right text-white outline-none"
        style={{ width: `${Math.max(shown.length, 2) + 1}ch`, minWidth: "3ch", maxWidth: "11ch", background: "transparent", boxShadow: "none", border: 0 }}
      />
      {suffix && <span className="text-sm font-normal text-white/50">{suffix}</span>}
    </label>
  );
}

function Calculator_() {
  const [principal, setPrincipal] = useState(2500000);
  const [rate, setRate] = useState(9);
  const [months, setMonths] = useState(180); // tenure is stored in months; the unit only changes how it's shown
  const [unit, setUnit] = useState<"years" | "months">("years");
  const inYears = unit === "years";

  const changeUnit = (next: "years" | "months") => {
    setUnit(next);
    if (next === "years") setMonths((m) => Math.min(Math.max(Math.round(m / 12) * 12, 12), 360)); // whole years, 1-30
  };

  const { emi, interest, interestPct } = useMemo(() => {
    const emi = calculateEmi(principal, rate, months);
    const interest = Math.max(emi * months - principal, 0);
    return { emi, interest, interestPct: Math.round((interest / (interest + principal)) * 100) };
  }, [principal, rate, months]);

  return (
    <section id="calculator" className="scroll-mt-16 relative mx-auto max-w-6xl px-5 py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-medium text-emerald-300">Try it right now</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          What will your loan <span className={gradientText}>really cost?</span>
        </h2>
      </Reveal>

      <Reveal delay={100}>
        <div className="lp-card relative mt-12 grid gap-8 rounded-3xl p-4 sm:p-6 md:grid-cols-2 md:p-10">
          <div className="flex flex-col justify-center space-y-8">
            <p className="text-sm text-white/50">Type a value or drag the slider — the result updates instantly.</p>
            {[
              { label: "Loan amount", prefix: "₹", suffix: "", min: 25000, max: 100000000, step: 25000, v: principal, set: setPrincipal, group: true, log: true },
              { label: "Interest rate", prefix: "", suffix: "% p.a.", min: 5, max: 20, step: 0.1, v: rate, set: setRate, group: false },
              {
                label: "Tenure",
                prefix: "",
                suffix: unit,
                min: inYears ? 1 : 3,
                max: inYears ? 30 : 360,
                step: 1,
                v: inYears ? months / 12 : months,
                set: (n: number) => setMonths(inYears ? Math.round(n * 12) : Math.round(n)),
                group: false,
              },
            ].map((s) => {
              // The amount spans 25k to 10 crore, so its slider is logarithmic: small amounts stay easy to pick.
              const log = "log" in s && s.log;
              const ratio = Math.log(s.max / s.min);
              const sliderMin = log ? 0 : s.min;
              const sliderMax = log ? 1000 : s.max;
              const sliderValue = log ? (1000 * Math.log(s.v / s.min)) / ratio : s.v;
              const onSlide = (t: number) => {
                if (!log) return s.set(t);
                const raw = s.min * Math.exp((t / 1000) * ratio);
                s.set(t >= 1000 ? s.max : Math.min(Math.max(Math.round(raw / s.step) * s.step, s.min), s.max));
              };
              return (
              <div key={s.label}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm">
                  <span className="flex items-center gap-3 text-white/60">
                    {s.label}
                    {s.label === "Tenure" && (
                      <span className="inline-flex rounded-lg border border-white/10 bg-white/[0.04] p-0.5 text-[11px] font-medium">
                        {(["years", "months"] as const).map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => changeUnit(u)}
                            aria-pressed={unit === u}
                            className={`rounded-md px-2.5 py-1 capitalize transition ${unit === u ? "bg-emerald-400/20 text-emerald-200" : "text-white/45 hover:text-white/80"}`}
                          >
                            {u}
                          </button>
                        ))}
                      </span>
                    )}
                  </span>
                  <NumberField value={s.v} min={s.min} max={s.max} prefix={s.prefix} suffix={s.suffix} group={s.group} onChange={s.set} label={s.label} />
                </div>
                <input
                  type="range"
                  aria-label={s.label}
                  className="lp-range mt-4 w-full"
                  min={sliderMin}
                  max={sliderMax}
                  step={log ? 1 : s.step}
                  value={sliderValue}
                  onChange={(e) => onSlide(Number(e.target.value))}
                  style={{ background: `linear-gradient(to right, #1fd1a0 ${((sliderValue - sliderMin) / (sliderMax - sliderMin)) * 100}%, rgba(255,255,255,0.1) 0)` }}
                />
                <div className="mt-1.5 flex justify-between text-[11px] text-white/30">
                  <span>{s.group ? money(s.min) : `${s.min}${s.suffix ? ` ${s.suffix.replace("% p.a.", "%")}` : ""}`}</span>
                  <span>{s.group ? money(s.max) : `${s.max}${s.suffix ? ` ${s.suffix.replace("% p.a.", "%")}` : ""}`}</span>
                </div>
              </div>
              );
            })}
          </div>

          <div className="flex flex-col items-center justify-center gap-6 rounded-2xl border border-white/5 bg-black/30 p-6">
            <div className="relative h-40 w-40">
              <div
                className="h-full w-full rounded-full transition-all duration-500"
                style={{
                  background: `conic-gradient(#1fd1a0 0 ${100 - interestPct}%, #fbbf24 ${100 - interestPct}% 100%)`,
                  mask: "radial-gradient(circle, transparent 58%, #000 59%)",
                  WebkitMask: "radial-gradient(circle, transparent 58%, #000 59%)",
                }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold">{interestPct}%</span>
                <span className="text-[11px] text-white/40">goes to interest</span>
              </div>
            </div>
            <div className="text-center">
              <p className="text-xs uppercase tracking-wider text-white/40">Monthly EMI</p>
              <p className={`mt-1 text-4xl font-semibold ${gradientText}`}>{money(Math.round(emi))}</p>
              <p className="mt-2 text-sm text-white/50">Total interest {money(Math.round(interest))}</p>
            </div>
            <Link href="/login?mode=register" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-200">
              Track this loan free <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/** True once the element has scrolled into view (stays true). */
function useShown<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown] as const;
}

const mockBox = "rounded-xl border border-white/10 bg-black/30 p-4";

function SignupVisual({ shown }: { shown: boolean }) {
  return (
    <div className={`${mockBox} space-y-2.5`}>
      <div className="h-8 rounded-lg bg-white/[0.06] px-3 text-xs leading-8 text-white/50">Your name</div>
      <div className="h-8 overflow-hidden rounded-lg bg-white/[0.06] px-3 text-xs leading-8 text-white/80">
        <span
          className="inline-block overflow-hidden whitespace-nowrap border-r border-emerald-300 align-middle"
          style={{ width: shown ? "11.5em" : "0", transition: "width 2s steps(16) 0.6s" }}
        >
          you@email.com
        </span>
      </div>
      <div className="flex h-8 items-center justify-center rounded-lg bg-gradient-to-r from-emerald-400 to-teal-300 text-xs font-semibold text-black" style={{ animation: shown ? "lp-pulse-ring 2s 2.6s infinite" : undefined }}>
        Create account
      </div>
    </div>
  );
}

function LoanVisual({ shown }: { shown: boolean }) {
  const rows = [
    { label: "Amount", value: "₹17,00,000", w: 72 },
    { label: "Rate", value: "11.00%", w: 45 },
    { label: "Tenure", value: "7 yrs", w: 28 },
  ];
  return (
    <div className={`${mockBox} space-y-3`}>
      {rows.map((r, i) => (
        <div key={r.label}>
          <div className="flex justify-between text-[11px]">
            <span className="text-white/45">{r.label}</span>
            <span className="font-medium text-white/80">{r.value}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
              style={{ width: shown ? `${r.w}%` : "0%", transition: `width 1.2s cubic-bezier(0.2,0.7,0.2,1) ${0.4 + i * 0.25}s` }}
            />
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between rounded-lg bg-emerald-400/10 px-3 py-2 text-xs ring-1 ring-emerald-400/20" style={{ opacity: shown ? 1 : 0, transition: "opacity 0.6s 1.6s" }}>
        <span className="text-emerald-200/80">EMI calculated</span>
        <span className="font-semibold text-emerald-300">₹29,108</span>
      </div>
    </div>
  );
}

function SaveVisual({ shown }: { shown: boolean }) {
  return (
    <div className={`${mockBox} relative`}>
      <svg viewBox="0 0 200 70" className="h-20 w-full" preserveAspectRatio="none">
        <path d="M0 10 C60 14 110 40 160 58 S190 66 200 66" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeDasharray="4 4" />
        <path
          pathLength={1}
          d="M0 10 C50 12 90 40 130 60 S170 68 200 68"
          fill="none"
          stroke="#1fd1a0"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1"
          style={{ strokeDashoffset: shown ? 0 : 1, transition: "stroke-dashoffset 2s ease-out 0.5s" }}
        />
      </svg>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-white/45">Closes 3 months earlier</span>
        <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 font-semibold text-emerald-300" style={{ opacity: shown ? 1 : 0, transform: shown ? "none" : "translateY(6px)", transition: "all 0.6s 2s" }}>
          ₹42,887 saved
        </span>
      </div>
    </div>
  );
}

const STEPS = [
  { n: "1", title: "Create your account", text: "Sign up with your email in seconds. Your dashboard is private to you.", Visual: SignupVisual },
  { n: "2", title: "Add your loans", text: "Enter amount, rate, tenure and charges once. Everything else is calculated.", Visual: LoanVisual },
  { n: "3", title: "Plan and save", text: "Simulate part-payments, watch the outstanding fall, and close the loan sooner.", Visual: SaveVisual },
];

function How() {
  const [ref, shown] = useShown<HTMLDivElement>();
  return (
    <section id="how" className="scroll-mt-16 relative mx-auto max-w-6xl px-5 py-28">
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-sky-500/10 blur-[110px]" />
      <Reveal className="relative mx-auto max-w-2xl text-center">
        <p className="text-sm font-medium text-emerald-300">How it works</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Up and running <span className={gradientText}>in minutes</span>
        </h2>
        <p className="mt-4 text-white/55">Three simple steps from sign-up to a clear plan.</p>
      </Reveal>

      <div ref={ref} className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-6">
        {/* connector: sits above the cards, behind the step badges, and draws itself in */}
        <div className="pointer-events-none absolute left-[16.6%] right-[16.6%] top-7 hidden h-px bg-white/10 md:block">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 shadow-[0_0_12px_rgba(31,209,160,0.8)]"
            style={{ width: shown ? "100%" : "0%", transition: "width 2.4s cubic-bezier(0.4,0,0.2,1) 0.3s" }}
          />
        </div>

        {STEPS.map(({ n, title, text, Visual }, i) => (
          <Reveal key={n} delay={i * 150} className="relative">
            <div className="flex justify-center">
              <span
                className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-[#05080a] text-lg font-semibold text-emerald-300 shadow-[0_0_24px_rgba(31,209,160,0.25)]"
                style={{ animation: shown ? `lp-pulse-ring 2.4s ${0.8 + i * 0.8}s 2` : undefined }}
              >
                {n}
              </span>
            </div>
            <div className="lp-card mt-6 h-full rounded-3xl p-6">
              <Visual shown={shown} />
              <h3 className="mt-6 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 mx-auto max-w-3xl px-5 py-24">
      <Reveal className="text-center">
        <p className="text-sm font-medium text-emerald-300">FAQ</p>
        <h2 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          Questions, <span className={gradientText}>answered</span>
        </h2>
      </Reveal>
      <div className="mt-12 space-y-3">
        {FAQ.map((item, i) => (
          <Reveal key={item.q} delay={i * 60}>
            <details className="lp-card group rounded-2xl px-6 py-5 open:border-emerald-400/30">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
                {item.q}
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/5 text-lg leading-none text-emerald-300 transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-white/60">{item.a}</p>
            </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="px-5 pb-24">
      <Reveal>
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-emerald-500/20 via-[#0b1114] to-sky-500/20 px-6 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-emerald-400/30 blur-[90px]" />
          <h2 className="relative text-4xl font-semibold tracking-tight sm:text-5xl">
            Stop guessing.<br />
            <span className={gradientText}>Start closing loans sooner.</span>
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-white/60">Free to start. Your data stays in your own account.</p>
          <Link
            href="/login?mode=register"
            className="group relative mt-8 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 text-sm font-semibold text-black transition hover:bg-emerald-200"
          >
            Get started <ArrowRight size={16} className="transition group-hover:translate-x-1" />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "EMI calculator", href: "#calculator" },
      { label: "How it works", href: "#how" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Tools",
    links: [
      { label: "EMI schedule", href: "#payoff" },
      { label: "Part-payment simulator", href: "#part-payment" },
      { label: "Foreclosure amount", href: "#foreclosure" },
      { label: "Credit health", href: "#credit" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/login?mode=register" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
];

function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/5 px-5 pb-8 pt-16">
      <div className="pointer-events-none absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
      <div className="pointer-events-none absolute -bottom-32 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-[100px]" />

      <div className="relative mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="EMI Pilot home">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl gradient-brand text-white shadow-lg shadow-emerald-500/20 transition group-hover:scale-105">
              <Wallet size={18} />
            </span>
            <span className="text-lg font-semibold tracking-tight">EMI Pilot</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/50">
            Track every EMI, simulate part-payments and know your foreclosure number — in one private dashboard.
          </p>
          <Link
            href="/login?mode=register"
            className="group mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-white/85 transition hover:border-emerald-400/50 hover:text-white"
          >
            Get started free <ArrowRight size={14} className="transition group-hover:translate-x-1" />
          </Link>
        </div>

        {FOOTER_COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/35">{col.title}</h3>
            <ul className="mt-4 space-y-3 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <NavLink to={l.href} className="group inline-flex items-center gap-1 text-white/60 transition hover:text-emerald-300">
                    {l.label}
                    <ArrowRight size={12} className="-translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="relative mx-auto mt-14 max-w-6xl border-t border-white/5 pt-6">
        <div className="flex flex-col items-center justify-between gap-3 text-xs text-white/40 sm:flex-row">
          <span className="flex items-center gap-2">
            <Lock size={13} className="text-emerald-300" /> Private by design — each account sees only its own data.
          </span>
          <span className="flex items-center gap-5">
            <Link href="/terms" className="transition hover:text-white">
              Terms &amp; Conditions
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              Back to top <ArrowUp size={13} />
            </button>
          </span>
        </div>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-white/30 sm:text-left">
          © {new Date().getFullYear()} EMI Pilot. Calculations are estimates for planning only and are not financial advice. Your bank&apos;s figures
          are final. Credit health shown here is an estimate, not an official bureau score.
        </p>
      </div>
    </footer>
  );
}

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

export function Landing() {
  return (
    <div id="top" className="min-h-screen overflow-x-clip scroll-smooth bg-[#05080a] text-white antialiased">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Features />
        <Calculator_ />
        <How />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
