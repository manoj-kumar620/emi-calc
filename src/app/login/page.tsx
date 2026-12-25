"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, User, Wallet } from "lucide-react";

type Mode = "login" | "register";

const PERKS = [
  "See every EMI, interest and outstanding balance at a glance",
  "Simulate part-payments before you make them",
  "Know your exact foreclosure amount",
  "Private dashboard — only you can see your loans",
];

function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="EMI Pilot home">
      <span
        className={`inline-flex items-center justify-center rounded-xl gradient-brand text-white shadow-lg shadow-emerald-500/25 transition group-hover:scale-105 ${
          size === "lg" ? "h-11 w-11" : "h-9 w-9"
        }`}
      >
        <Wallet size={size === "lg" ? 20 : 18} />
      </span>
      <span className={`font-semibold tracking-tight text-white ${size === "lg" ? "text-xl" : "text-base"}`}>EMI Pilot</span>
    </Link>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden border-r border-white/5 lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-[26rem] w-[26rem] rounded-full bg-emerald-500/25 blur-[110px]" style={{ animation: "lp-float 14s ease-in-out infinite" }} />
        <div className="absolute -right-10 bottom-10 h-96 w-96 rounded-full bg-sky-500/20 blur-[110px]" style={{ animation: "lp-float 18s ease-in-out infinite reverse" }} />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
            maskImage: "radial-gradient(ellipse 80% 70% at 40% 40%, #000 30%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 40% 40%, #000 30%, transparent 80%)",
          }}
        />
      </div>

      <div className="relative">
        <Logo size="lg" />
      </div>

      <div className="relative">
        <h2 className="lp-rise text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
          Your loans, <span className="lp-shimmer">finally under control.</span>
        </h2>
        <ul className="mt-8 space-y-3.5">
          {PERKS.map((p, i) => (
            <li key={p} className="lp-rise flex items-start gap-3 text-white/65" style={{ animationDelay: `${0.25 + i * 0.12}s` }}>
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-300" />
              {p}
            </li>
          ))}
        </ul>

        <div className="lp-rise relative mt-10 max-w-sm" style={{ animationDelay: "0.9s" }}>
          <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-emerald-500/25 to-sky-500/20 blur-2xl" />
          <div className="relative rounded-2xl border border-white/10 bg-[#0b1114]/90 p-4 backdrop-blur">
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>Outstanding</span>
              <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 font-medium text-emerald-300">on track</span>
            </div>
            <p className="mt-1 text-2xl font-semibold">₹14,83,579</p>
            <svg viewBox="0 0 300 60" className="mt-3 h-14 w-full" preserveAspectRatio="none">
              <path pathLength={1} className="lp-draw" d="M0 6 C80 10 150 28 220 46 S290 56 300 58" fill="none" stroke="#1fd1a0" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      <p className="relative text-xs text-white/35">Estimates only, not financial advice.</p>
    </aside>
  );
}

function AuthForm() {
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";
  const strength = Math.min(4, Math.floor(password.length / 3)); // rough length hint, not a real strength meter

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? { name, email, password } : { email, password }),
      });
      if (res.ok) {
        // Full reload so the app boots fresh with this user's data.
        window.location.assign("/");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Try again.");
    } catch {
      setError("Network error. Check your connection.");
    }
    setBusy(false);
  };

  const field =
    "w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-emerald-400/60 focus:bg-white/[0.07] focus:shadow-[0_0_0_4px_rgba(31,209,160,0.12)]";

  return (
    <div className="w-full max-w-md">
      <div className="lp-rise">
        <h1 className="text-3xl font-semibold tracking-tight">{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-white/55">
          {isRegister ? "Start tracking your loans in your own private dashboard." : "Sign in to see your loans and credit score."}
        </p>
      </div>

      {/* sliding Sign in / Create account switch */}
      <div className="lp-rise relative mt-7 grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.04] p-1 text-sm font-medium" style={{ animationDelay: "0.08s" }}>
        <span
          className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white/10 shadow-sm transition-transform duration-300 ease-out"
          style={{ transform: isRegister ? "translateX(100%)" : "none" }}
        />
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={`relative z-10 rounded-lg py-2 transition ${mode === m ? "text-white" : "text-white/50 hover:text-white/80"}`}
          >
            {m === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {isRegister && (
          <label className="lp-rise block text-sm font-medium text-white/80">
            Full name
            <span className="relative mt-1.5 block">
              <User size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />
              <input className={field} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </span>
          </label>
        )}

        <label className="block text-sm font-medium text-white/80">
          Email
          <span className="relative mt-1.5 block">
            <Mail size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />
            <input
              type="email"
              className={field}
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
            />
          </span>
        </label>

        <label className="block text-sm font-medium text-white/80">
          Password
          <span className="relative mt-1.5 block">
            <Lock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />
            <input
              type={showPw ? "text" : "password"}
              className={`${field} pr-12`}
              placeholder={isRegister ? "At least 8 characters" : "Your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 8 : undefined}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/40 transition hover:text-white"
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </span>
          {isRegister && (
            <span className="mt-2 flex items-center gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i < strength ? "bg-emerald-400" : "bg-white/10"}`} />
              ))}
            </span>
          )}
        </label>

        {error && (
          <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-sm text-rose-200" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 py-3.5 text-sm font-semibold text-black shadow-lg shadow-emerald-500/25 transition hover:shadow-emerald-400/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-black/30 border-t-black" /> Please wait…
            </>
          ) : (
            <>
              {isRegister ? "Create account" : "Sign in"} <ArrowRight size={16} className="transition group-hover:translate-x-1" />
            </>
          )}
        </button>
      </form>

      {isRegister && (
        <p className="mt-4 text-center text-xs leading-relaxed text-white/40">
          By creating an account you agree to our{" "}
          <Link href="/terms" target="_blank" className="text-emerald-300 hover:underline">
            Terms &amp; Conditions
          </Link>
          .
        </p>
      )}

      <p className="mt-6 text-center text-sm text-white/50">
        {isRegister ? "Already have an account?" : "New here?"}{" "}
        <button type="button" onClick={() => switchMode(isRegister ? "login" : "register")} className="font-semibold text-emerald-300 hover:underline">
          {isRegister ? "Sign in" : "Create one"}
        </button>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-screen bg-[#05080a] text-white antialiased lg:grid-cols-2">
      <BrandPanel />

      <main className="relative flex flex-col px-5 py-6 sm:px-10">
        <div className="pointer-events-none absolute inset-0 lg:hidden">
          <div className="absolute -top-20 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-[100px]" />
        </div>

        <div className="relative flex items-center justify-between">
          <span className="lg:invisible">
            <Logo />
          </span>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/50 transition hover:text-white">
            <ArrowLeft size={14} /> Back to home
          </Link>
        </div>

        <div className="relative flex flex-1 items-center justify-center py-10">
          <Suspense fallback={null}>
            <AuthForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
