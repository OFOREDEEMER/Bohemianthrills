/**
 * Canonical creator types for workspace UI (adaptive nav, switcher).
 * Keep in sync with keys used in `StudioNav` `TYPE_NAV_EXTRAS`.
 */
export const CREATOR_TYPE_LABELS = {
  builder: "Builder",
  visual_artist: "Visual artist",
  musician: "Musician",
  filmmaker: "Filmmaker",
  educator: "Educator",
} as const;

export type CreatorType = keyof typeof CREATOR_TYPE_LABELS;
