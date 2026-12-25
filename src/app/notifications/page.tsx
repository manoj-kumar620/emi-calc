"use client";

import { useMemo, useState } from "react";
import { Bell, BellRing, ShieldAlert } from "lucide-react";
import { getLoanAlerts } from "@/lib/loan-engine";
import { useLoanStore } from "@/store/loan-store";
import { useIsClient } from "@/lib/use-is-client";

export default function NotificationsPage() {
  const loans = useLoanStore((s) => s.loans);
  const isClient = useIsClient();
  const [requested, setPermission] = useState<NotificationPermission | null>(null);
  const permission: NotificationPermission | "unsupported" =
    requested ?? (!isClient ? "default" : "Notification" in window ? Notification.permission : "unsupported");

  const alerts = useMemo(
    () => loans.flatMap((loan) => getLoanAlerts(loan).map((text) => ({ loan: loan.name, type: loan.loanType, text }))),
    [loans],
  );

  const requestBrowserPermission = async () => {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      new Notification("EMI Pilot", { body: "Notifications are on. We'll alert you on EMI dates." });
    }
  };

  const supported = permission !== "unsupported";
  const granted = permission === "granted";

  return (
    <div className="space-y-5">
      <section className="card-elevated relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--brand-soft)] blur-2xl" />
        <div className="relative grid gap-4 md:grid-cols-[1.4fr_auto] md:items-center">
          <div>
            <span className="chip chip-brand">Alerts</span>
            <h1 className="mt-3 text-2xl font-semibold">Stay ahead of every EMI</h1>
            <p className="mt-1 max-w-xl text-sm text-[var(--foreground-muted)]">
              Enable browser notifications and we&apos;ll remind you of upcoming debits, late fee risks and closure milestones.
            </p>
          </div>
          <button
            type="button"
            onClick={requestBrowserPermission}
            disabled={!supported || granted}
            className={`btn-primary ${granted ? "opacity-80" : ""}`}
          >
            {granted ? <><BellRing size={16} /> Notifications on</> : <><Bell size={16} /> Enable notifications</>}
          </button>
        </div>
        {!supported && (
          <p className="relative mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            <ShieldAlert size={14} /> Your browser doesn&apos;t support web notifications.
          </p>
        )}
        {permission === "denied" && (
          <p className="relative mt-3 inline-flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            <ShieldAlert size={14} /> Notifications are blocked in your browser settings.
          </p>
        )}
      </section>

      <section className="card-elevated p-5">
        <h3 className="text-base font-semibold">Upcoming alerts</h3>
        {alerts.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">No alerts yet. Add a loan and we&apos;ll generate reminders.</p>
        ) : (
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {alerts.map((item, index) => (
              <li
                key={`${item.loan}-${index}`}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm"
              >
                <p className="text-xs uppercase tracking-wider text-[var(--foreground-muted)]">{item.type}</p>
                <p className="mt-0.5 font-semibold">{item.loan}</p>
                <p className="mt-1 text-[var(--foreground-muted)]">{item.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
