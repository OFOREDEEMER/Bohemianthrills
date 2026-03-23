/**
 * Feed types — BT.xyz canonical.
 * ContentMode imported from types/social.ts (single source of truth).
 */
export { ContentMode } from "./social";

// Integrity band — visual tier shown on post cards and profiles.
// Names are BT.xyz canonical — TBD founder confirmation (currently using working names).
// Mechanics are Phase 2 (SENTRA-derived). v1 shows static band from mock data only.
export type IntegrityBand =
  | "nascent"
  | "signal"
  | "resonant"
  | "coherent"
  | "sovereign";

// FeedPostMock — used for development/UI build before DB is wired.
// Replace with FeedPost from types/social.ts once real data layer is live.
export interface FeedPostMock {
  id: string;
  /** Stable id for attunement + tier controls (matches a creator row when wired to DB) */
  authorId: string;
  authorName: string;
  handle: string;
  avatarUrl: string | null;
  contentMode: import("./social").ContentMode;
  integrityBand: IntegrityBand;
  body: string;
  postType: "SHORT_FORM" | "LONG_FORM";
  createdAt: string;
  resonateCount: number;
  amplifyCount: number;
  anchorCount: number;
}
