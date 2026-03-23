/**
 * CURRENT — signal queue store.
 * Queues signals client-side and flushes to the API in batches.
 * Flush trigger: 10 items queued OR 30s interval (handled by CurrentProvider).
 */
import type { Signal } from "@/types/current";
import { SignalSource, SignalType } from "@/types/current";

const STORAGE_KEY = "bt.xyz.current.queue";

export function getQueuedSignals(): Signal[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueSignal(signal: Omit<Signal, "id" | "capturedAt">): Signal {
  const full: Signal = {
    ...signal,
    id: crypto.randomUUID(),
    capturedAt: new Date().toISOString(),
  };
  const queue = getQueuedSignals();
  queue.push(full);
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
  }
  return full;
}

export function clearQueuedSignals(ids: string[]): void {
  if (typeof window === "undefined") return;
  const queue = getQueuedSignals().filter((s) => !ids.includes(s.id));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
}

export function removeSignalsFromQueue(signals: Signal[]): void {
  clearQueuedSignals(signals.map((s) => s.id));
}

export { SignalSource, SignalType };
