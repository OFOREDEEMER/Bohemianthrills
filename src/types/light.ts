/**
 * INTERNAL NAME NOTICE — PENDING RENAME
 *
 * "Light" is the internal ecosystem AI foundation name.
 * BT.xyz must deploy under its own registered AI name for IP/liability reasons.
 * Founder to confirm BT.xyz AI name before this surface is built.
 *
 * The session/message mechanics are valid and preserved.
 * AI surface is v2+ — do not build until entity name is confirmed.
 */

export enum MessageRole {
  USER = "USER",
  LIGHT = "LIGHT",
}

export interface LightSession {
  id: string;
  userId: string;
  startedAt: string;
  lastMessageAt: string;
  contextSummary: string | null;
}

export interface LightMessage {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}
