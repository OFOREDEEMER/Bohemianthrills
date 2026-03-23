/**
 * Usage metric keys for daily_usage + plan limit checks (Phase 11).
 */
export const USAGE_METRICS = {
  POST_PUBLISH: "post_publish",
  AI_COMPLETION: "ai_completion",
} as const;

export type UsageMetric = (typeof USAGE_METRICS)[keyof typeof USAGE_METRICS];
