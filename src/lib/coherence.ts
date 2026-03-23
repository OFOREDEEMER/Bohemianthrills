/**
 * Coherence scoring engine — server-only. Import from server actions and API routes.
 */
import { and, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { coherenceEvents, coherenceScores } from "@/lib/db/schema";
import { createNotification } from "@/lib/notifications";
import {
  stampBandCrossed,
  stampIntegrityMilestone,
} from "@/lib/soul-ledger";

// ─── Band Thresholds ──────────────────────────────────────────────────────────

export const BANDS = {
  unscored: { min: 0, max: 0, label: "Unscored" },
  latent: { min: 0, max: 39.99, label: "Latent" },
  current: { min: 40, max: 59.99, label: "Current" },
  kindled: { min: 60, max: 74.99, label: "Kindled" },
  beacon: { min: 75, max: 89.99, label: "Beacon" },
  luminant: { min: 90, max: 100, label: "Luminant" },
} as const;

export type CoherenceBand = keyof typeof BANDS;

export const SCORE_MILESTONES = [50, 75, 90, 99];

// ─── Dimension Keys ───────────────────────────────────────────────────────────

export type DimensionKey =
  | "dimContentCoherence"
  | "dimClarity"
  | "dimInnovation"
  | "dimCreativeConsistency"
  | "dimCoCreativeBalance"
  | "dimCommunityConduct"
  | "dimCommerceIntegrity"
  | "dimDepthOfSignal"
  | "dimOriginality"
  | "dimRepairIndex"
  | "dimPresenceConsistency"
  | "dimCrossPlatformAlignment";

export const DIMENSION_KEYS: DimensionKey[] = [
  "dimContentCoherence",
  "dimClarity",
  "dimInnovation",
  "dimCreativeConsistency",
  "dimCoCreativeBalance",
  "dimCommunityConduct",
  "dimCommerceIntegrity",
  "dimDepthOfSignal",
  "dimOriginality",
  "dimRepairIndex",
  "dimPresenceConsistency",
  "dimCrossPlatformAlignment",
];

// ─── Band Calculation ─────────────────────────────────────────────────────────

export function scoreToBand(score: number): Exclude<CoherenceBand, "unscored"> {
  if (score >= 90) return "luminant";
  if (score >= 75) return "beacon";
  if (score >= 60) return "kindled";
  if (score >= 40) return "current";
  return "latent";
}

// ─── Score Initialization ───────────────────────────────────────────────────

export async function initializeCoherenceScore(userId: string): Promise<void> {
  await db
    .insert(coherenceScores)
    .values({
      userId,
      score: "30.00",
      band: "unscored",
    })
    .onConflictDoNothing({ target: coherenceScores.userId });
}

// ─── Core Score Update ────────────────────────────────────────────────────────

export async function applyCoherenceEvent(params: {
  userId: string;
  eventType: string;
  delta: number;
  dimension?: DimensionKey | null;
  referenceId?: string;
  referenceType?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const {
    userId,
    eventType,
    delta,
    dimension,
    referenceId,
    referenceType,
    metadata,
  } = params;

  const [current] = await db
    .select()
    .from(coherenceScores)
    .where(eq(coherenceScores.userId, userId))
    .limit(1);

  if (!current) {
    await initializeCoherenceScore(userId);
    return applyCoherenceEvent(params);
  }

  const prevScore = parseFloat(String(current.score));
  const prevBand = current.band as string;

  const newRawScore = prevScore + delta;
  const newScore = Math.max(0, Math.min(100, newRawScore));
  const newBand = scoreToBand(newScore);

  const dimUpdate: Partial<
    Record<DimensionKey, string>
  > = {};
  if (dimension) {
    const prevDimValue = current[dimension as keyof typeof current];
    const prevDim =
      prevDimValue != null ? parseFloat(String(prevDimValue)) : 50;
    const newDim = Math.max(0, Math.min(100, prevDim + delta));
    dimUpdate[dimension] = newDim.toFixed(2);
  }

  await db
    .update(coherenceScores)
    .set({
      score: newScore.toFixed(2),
      band: newBand,
      ...dimUpdate,
      calculatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(coherenceScores.userId, userId));

  await db.insert(coherenceEvents).values({
    userId,
    eventType,
    dimension: dimension ?? null,
    scoreDelta: delta.toFixed(2),
    scoreAfter: newScore.toFixed(2),
    bandBefore: prevBand,
    bandAfter: newBand,
    referenceId: referenceId ?? null,
    referenceType: referenceType ?? null,
    metadata: metadata ?? null,
  });

  if (newBand !== prevBand) {
    await stampBandCrossed({
      userId,
      bandBefore: prevBand,
      bandAfter: newBand,
      score: newScore,
    });
    const bandLabel =
      BANDS[newBand as keyof typeof BANDS]?.label ?? String(newBand);
    await createNotification({
      userId,
      type: "band_crossed",
      customBody: `Your Coherence Score entered ${bandLabel}`,
    }).catch(() => {});
  }

  for (const milestone of SCORE_MILESTONES) {
    if (prevScore < milestone && newScore >= milestone) {
      await stampIntegrityMilestone({ userId, score: newScore, milestone });
      await createNotification({
        userId,
        type: "integrity_milestone",
        customBody: `Coherence Score reached ${milestone}`,
      }).catch(() => {});
    }
  }
}

// ─── Preset Event Helpers ─────────────────────────────────────────────────────

export async function scorePostPublished(params: {
  userId: string;
  postId: string;
  contentMode: "HUMAN" | "CO_CREATION" | "AI";
}): Promise<void> {
  const delta =
    params.contentMode === "HUMAN"
      ? 0.8
      : params.contentMode === "CO_CREATION"
        ? 0.5
        : 0.3;
  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "post_published",
    delta,
    dimension: "dimContentCoherence",
    referenceId: params.postId,
    referenceType: "post",
    metadata: { contentMode: params.contentMode },
  });
  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "post_published_depth",
    delta: delta * 0.5,
    dimension: "dimDepthOfSignal",
    referenceId: params.postId,
    referenceType: "post",
  });
}

export async function scoreResonateReceived(params: {
  userId: string;
  postId: string;
  interactionId?: string;
}): Promise<void> {
  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "resonate_received",
    delta: 0.3,
    dimension: "dimDepthOfSignal",
    referenceId: params.postId,
    referenceType: "post",
  });
}

export async function scoreAnchorReceived(params: {
  userId: string;
  postId: string;
}): Promise<void> {
  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "anchor_received",
    delta: 0.5,
    dimension: "dimCommunityConduct",
    referenceId: params.postId,
    referenceType: "post",
  });
}

export async function scoreBlockReceived(params: { userId: string }): Promise<void> {
  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "block_received",
    delta: -1.0,
    dimension: "dimCommunityConduct",
  });
}

export async function scoreRepairAcknowledged(params: {
  userId: string;
}): Promise<void> {
  const repairEvents = await db
    .select()
    .from(coherenceEvents)
    .where(
      and(
        eq(coherenceEvents.userId, params.userId),
        eq(coherenceEvents.eventType, "repair_acknowledged")
      )
    );

  if (repairEvents.length >= 5) return;

  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "repair_acknowledged",
    delta: 2.0,
    dimension: "dimRepairIndex",
  });
}

// ─── Score Fetch ──────────────────────────────────────────────────────────────

export async function getCoherenceScore(userId: string) {
  const [row] = await db
    .select()
    .from(coherenceScores)
    .where(eq(coherenceScores.userId, userId))
    .limit(1);

  return row ?? null;
}

// ─── Trajectory Calculation ───────────────────────────────────────────────────

export async function getScoreTrajectory(
  userId: string,
  days: 7 | 30 = 7
): Promise<{ delta: number; direction: "rising" | "declining" | "stable" } | null> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const events = await db
    .select({ scoreDelta: coherenceEvents.scoreDelta })
    .from(coherenceEvents)
    .where(
      and(
        eq(coherenceEvents.userId, userId),
        gte(coherenceEvents.occurredAt, since)
      )
    );

  if (events.length === 0) return null;

  const totalDelta = events.reduce(
    (sum, e) => sum + parseFloat(String(e.scoreDelta ?? 0)),
    0
  );

  return {
    delta: parseFloat(totalDelta.toFixed(2)),
    direction:
      totalDelta > 0.5 ? "rising" : totalDelta < -0.5 ? "declining" : "stable",
  };
}
