"use client";

/**
 * CURRENT — React context provider.
 * Flushes the CURRENT signal queue to the API every 30s or when it reaches 10 items.
 *
 * Internal ecosystem name: SentraProvider (ELL). BT.xyz name: CurrentProvider.
 * Phase 2 — not wired up in MVP. Drop this into root layout when CURRENT is live.
 */

import { useEffect } from "react";
import { getQueuedSignals, removeSignalsFromQueue } from "@/lib/current/store";

const FLUSH_INTERVAL_MS = 30_000;
const FLUSH_THRESHOLD = 10;

async function flushQueue(): Promise<void> {
  const signals = getQueuedSignals();
  if (signals.length === 0) return;
  try {
    const res = await fetch("/api/current/signals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signals }),
    });
    if (res.ok) removeSignalsFromQueue(signals);
  } catch {
    // queue persists — will retry on next flush
  }
}

export function CurrentProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const interval = setInterval(() => {
      const queue = getQueuedSignals();
      if (queue.length >= FLUSH_THRESHOLD) flushQueue();
    }, FLUSH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  return <>{children}</>;
}
