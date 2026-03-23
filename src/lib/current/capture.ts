/**
 * CURRENT — signal capture.
 * Enqueues a signal into the local CURRENT queue.
 */
import type { SignalSource, SignalType } from "@/types/current";
import { enqueueSignal } from "./store";

export function captureSignal(
  type: SignalType,
  source: SignalSource,
  payload: Record<string, unknown>,
  userId: string = "anonymous"
): void {
  enqueueSignal({ userId, type, source, payload });
}
