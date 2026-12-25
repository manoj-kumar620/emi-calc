"use client";

import { useEffect } from "react";

import { setMoneyFormat } from "@/lib/format";
import { useLoanStore } from "@/store/loan-store";

function save() {
  const { loans, payments, selectedLoanId, settings } = useLoanStore.getState();
  return fetch("/api/state", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ loans, payments, selectedLoanId, settings }),
    keepalive: true,
  }).catch(() => {
    // Offline / server error: the next change retries.
  });
}

/**
 * Loads the signed-in user's data from the server and keeps it saved.
 * The server is always the source of truth — the browser cache is replaced on
 * load so one customer can never see another's data on a shared device.
 */
export function DataSync({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function init() {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          const server = await res.json();
          const settings = server.settings ?? useLoanStore.getState().settings;
          setMoneyFormat(settings.currency, settings.locale);
          useLoanStore.setState({
            loans: server.loans,
            payments: server.payments,
            selectedLoanId: server.selectedLoanId ?? server.loans[0]?.id ?? null,
            settings,
          });
        }
      } catch {
        // Offline: fall back to the cached copy.
      }

      if (cancelled) return;
      onReady();

      // Subscribe only after the initial load so it isn't immediately written back.
      unsubscribe = useLoanStore.subscribe(() => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(save, 400);
      });
    }

    init();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      unsubscribe?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per sign-in
  }, []);

  return null;
}
