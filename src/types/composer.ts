/**
 * Composer types — BT.xyz canonical.
 * ContentMode & PostVisibility: enums from types/social.ts (single source of truth).
 */
export { ContentMode, PostVisibility } from "./social";

// Post form type — controls editor treatment (word count, formatting hints)
export type PostFormType = "SHORT_FORM" | "LONG_FORM" | "VISUAL";
