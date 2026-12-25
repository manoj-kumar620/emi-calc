"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Calculator,
  ChartLine,
  Cog,
  CreditCard,
  Gauge,
  History,
  Landmark,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Scale,
  Wallet,
  X,
} from "lucide-react";
import { DataSync } from "@/components/data-sync";
import { Landing } from "@/components/landing";
import { ThemeToggle } from "@/components/theme-toggle";
import { setMoneyFormat } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/add-loan", label: "Add Loan", icon: CreditCard },
  { href: "/emi-schedule", label: "EMI Schedule", icon: ListChecks },
  { href: "/payment-history", label: "Payments", icon: History },
  { href: "/part-payment", label: "Part Payment", icon: Calculator },
  { href: "/foreclosure", label: "Foreclosure", icon: Landmark },
  { href: "/analytics", label: "Analytics", icon: ChartLine },
  { href: "/credit-score", label: "Credit Score", icon: Gauge },
  { href: "/comparison", label: "Compare", icon: Scale },
  { href: "/notifications", label: "Alerts", icon: Bell },
  { href: "/settings", label: "Settings", icon: Cog },
];

type User = { id: string; name: string; email: string };

function Shell({ children, user, onLogout }: { children: React.ReactNode; user: User; onLogout: () => void }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const currency = useLoanStore((s) => s.settings.currency);
  const locale = useLoanStore((s) => s.settings.locale);

  // Keep the module-level money formatter in sync before children render, and
  // remount the page subtree (via `key`) so every amount re-formats instantly.
  setMoneyFormat(currency, locale);

  // Close the mobile drawer on navigation (adjust state during render, not in an effect).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  const activeLink = links.find((l) => l.href === pathname) ?? links[0];

  return (
    <div className="min-h-screen gradient-hero-light text-[var(--foreground)]">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col lg:flex-row">
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[var(--border)] lg:bg-[var(--surface)]/70 lg:backdrop-blur lg:px-4 lg:py-6">
          <Link href="/" className="flex items-center gap-2 px-2 pb-6">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-white shadow-md">
              <Wallet size={18} />
            </span>
            <div className="leading-tight">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--foreground-muted)]">Loan</p>
              <p className="text-base font-semibold">EMI Pilot</p>
            </div>
          </Link>
          <nav className="flex flex-1 flex-col gap-1">
            {links.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group inline-flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]"
                      : "text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                      active
                        ? "bg-[var(--brand)] text-white shadow-sm"
                        : "bg-[var(--surface-muted)] text-[var(--foreground-muted)] group-hover:text-[var(--foreground)]"
                    }`}
                  >
                    <Icon size={15} />
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-xs text-[var(--foreground-muted)]">
            <p className="font-semibold text-[var(--foreground)]">Bank-grade math</p>
            <p className="mt-1 leading-relaxed">Track EMIs, run part-payment what-ifs, and stay ahead of rate changes.</p>
          </div>
        </aside>

        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur">
            <div className="flex items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 py-3 md:px-6">
              <div className="flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileOpen((v) => !v)}
                  className="btn-ghost"
                  aria-label={mobileOpen ? "Close menu" : "Open menu"}
                >
                  {mobileOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
                <Link href="/" className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg gradient-brand text-white shadow-sm">
                    <Wallet size={16} />
                  </span>
                  <span className="whitespace-nowrap text-sm font-semibold">EMI Pilot</span>
                </Link>
              </div>
              <div className="hidden lg:flex lg:items-center lg:gap-2">
                <activeLink.icon size={18} className="text-[var(--brand)]" />
                <h1 className="text-lg font-semibold">{activeLink.label}</h1>
              </div>
              <div className="flex items-center gap-1 sm:gap-2">
                <Link href="/add-loan" className="hidden md:inline-flex btn-primary !py-2 !px-3 text-sm">
                  <CreditCard size={15} /> Add Loan
                </Link>
                <span className="hidden max-w-40 truncate text-sm font-medium sm:inline" title={user.email}>
                  Hi, {user.name.split(" ")[0]}
                </span>
                <ThemeToggle />
                <button type="button" onClick={onLogout} className="btn-ghost" aria-label="Log out" title="Log out">
                  <LogOut size={16} />
                </button>
              </div>
            </div>
          </header>

          {/* Mobile slide-in drawer (opens left-to-right) */}
          <div className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? "" : "pointer-events-none"}`}>
            <div
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
              className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${
                mobileOpen ? "opacity-100" : "opacity-0"
              }`}
            />
            <aside
              className={`absolute left-0 top-0 flex h-full w-72 max-w-[80%] flex-col border-r border-[var(--border)] bg-[var(--surface)] px-4 py-5 shadow-2xl transition-transform duration-300 ease-out ${
                mobileOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="flex items-center justify-between pb-4">
                <Link href="/" className="flex items-center gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl gradient-brand text-white shadow-md">
                    <Wallet size={18} />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--foreground-muted)]">Loan</p>
                    <p className="text-base font-semibold">EMI Pilot</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="btn-ghost"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
                {links.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`group inline-flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-[var(--brand-soft)] text-[var(--brand-strong)] dark:text-[var(--brand)]"
                          : "text-[var(--foreground-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                          active
                            ? "bg-[var(--brand)] text-white shadow-sm"
                            : "bg-[var(--surface-muted)] text-[var(--foreground-muted)] group-hover:text-[var(--foreground)]"
                        }`}
                      >
                        <Icon size={15} />
                      </span>
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </aside>
          </div>

          <main className="flex-1 px-4 py-5 md:px-6 md:py-6">
            <div key={`${currency}-${locale}`} className="fade-in">{children}</div>
          </main>

          <footer className="border-t border-[var(--border)] bg-[var(--surface)]/60 px-4 py-3 text-center text-xs text-[var(--foreground-muted)] md:px-6">
            Your loans are saved securely to your account.
          </footer>
        </div>
      </div>
    </div>
  );
}

const PUBLIC_PATHS = ["/login", "/terms"]; // open to everyone, rendered without the app shell

/** Gate: only signed-in customers see the app; each gets their own data. */
export function AppShell({ children, hasSession }: { children: React.ReactNode; hasSession: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(hasSession ? undefined : null); // undefined = still checking; no cookie = signed out
  const [ready, setReady] = useState(false);
  const isPublic = PUBLIC_PATHS.includes(pathname);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setUser(data?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    if (!user && !isPublic && pathname !== "/") router.replace("/");
    if (user && pathname === "/login") router.replace("/"); // signed-in users skip the login page
  }, [user, isPublic, pathname, router]);

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    // Wipe the browser cache so the next person on this device starts clean.
    useLoanStore.setState({ loans: [], payments: [], selectedLoanId: null });
    useLoanStore.persist.clearStorage();
    window.location.assign("/");
  };

  if (isPublic) return <>{children}</>;
  if (!user) return user === null && pathname === "/" ? <Landing /> : null; // public landing at the root

  return (
    <>
      <DataSync onReady={() => setReady(true)} />
      {ready ? (
        <Shell user={user} onLogout={onLogout}>
          {children}
        </Shell>
      ) : (
        <div className="flex min-h-screen items-center justify-center text-sm text-[var(--foreground-muted)]">Loading your loans…</div>
      )}
    </>
  );
}
