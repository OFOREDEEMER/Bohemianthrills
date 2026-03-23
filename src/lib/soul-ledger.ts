import { createHash } from "crypto";
import { createId } from "@paralleldrive/cuid2";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { soulLedger } from "@/lib/db/schema";

export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

export async function stampContentPublished({
  userId,
  postId,
  content,
}: {
  userId: string;
  postId: string;
  content: string;
}) {
  const contentHash = hashContent(content);
  await db.insert(soulLedger).values({
    id: createId(),
    userId,
    stampType: "content_published",
    label: "Content Published",
    description: "A signal was sent.",
    contentHash,
    referenceId: postId,
    referenceType: "post",
    isMilestone: false,
  });
  return contentHash;
}

export async function stampAccountCreated({ userId }: { userId: string }) {
  await db.insert(soulLedger).values({
    id: createId(),
    userId,
    stampType: "account_created",
    label: "Account Created",
    description: "The sovereign record began.",
    isMilestone: true,
    milestoneLabel: "Origin",
  });
}

/**
 * Fired when a creator reaches a new Coherence Score band.
 */
export async function stampBandCrossed(params: {
  userId: string;
  bandBefore: string;
  bandAfter: string;
  score: number;
}): Promise<void> {
  const bandLabels: Record<string, string> = {
    unscored: "Unscored",
    latent: "Latent",
    current: "Current",
    kindled: "Kindled",
    beacon: "Beacon",
    luminant: "Luminant",
  };

  await db.insert(soulLedger).values({
    id: createId(),
    userId: params.userId,
    stampType: "band_crossed",
    label: `Entered ${bandLabels[params.bandAfter] ?? params.bandAfter}`,
    description: `Coherence Score crossed from ${bandLabels[params.bandBefore] ?? params.bandBefore} into ${bandLabels[params.bandAfter] ?? params.bandAfter} at ${params.score.toFixed(1)}.`,
    isMilestone: true,
    milestoneLabel: `${bandLabels[params.bandAfter] ?? params.bandAfter} Tier`,
    metadata: {
      bandBefore: params.bandBefore,
      bandAfter: params.bandAfter,
      scoreAtCrossing: params.score,
    },
  });
}

/**
 * Fired when a Coherence Score milestone is reached (50, 75, 90, 99).
 */
export async function stampIntegrityMilestone(params: {
  userId: string;
  score: number;
  milestone: number;
}): Promise<void> {
  await db.insert(soulLedger).values({
    id: createId(),
    userId: params.userId,
    stampType: "integrity_milestone",
    label: `Coherence Score: ${params.milestone}`,
    description: `Reached a Coherence Score of ${params.milestone}. Consistency, depth, and originality are compounding.`,
    isMilestone: true,
    milestoneLabel: `Score ${params.milestone}`,
    metadata: { milestone: params.milestone, scoreAtMilestone: params.score },
  });
}

/**
 * Fired when content authorship is verified (content hash matched, FOSPA attribution set).
 */
export async function stampAuthorshipVerified(params: {
  userId: string;
  postId: string;
  contentHash: string;
}): Promise<void> {
  await db.insert(soulLedger).values({
    id: createId(),
    userId: params.userId,
    stampType: "authorship_verified",
    label: "Authorship Verified",
    description: "Content hash recorded. Authorship timestamped and sealed.",
    contentHash: params.contentHash,
    referenceId: params.postId,
    referenceType: "post",
    isMilestone: false,
    metadata: { postId: params.postId },
  });
}

/**
 * Fired when a creator publicly acknowledges a conduct correction.
 */
export async function stampRepairAcknowledged(params: {
  userId: string;
  note?: string;
}): Promise<void> {
  await db.insert(soulLedger).values({
    id: createId(),
    userId: params.userId,
    stampType: "repair_acknowledged",
    label: "Repair Acknowledged",
    description:
      "A public acknowledgment of repair was recorded. This signal contributes modestly to the Repair Index.",
    isMilestone: false,
    metadata: params.note ? { note: params.note } : undefined,
  });
}

/**
 * Fired on platform milestones: first 10 posts, first 100 resonances, etc.
 */
export async function stampPlatformMilestone(params: {
  userId: string;
  milestoneKey: string;
  label: string;
  description: string;
}): Promise<void> {
  await db.insert(soulLedger).values({
    id: createId(),
    userId: params.userId,
    stampType: "platform_milestone",
    label: params.label,
    description: params.description,
    isMilestone: true,
    milestoneLabel: params.milestoneKey,
    metadata: { milestoneKey: params.milestoneKey },
  });
}

/**
 * Fetch Soul Ledger entries for a user (reverse chronological).
 */
export async function getLedgerEntries(params: {
  userId: string;
  limit?: number;
  offset?: number;
  milestonesOnly?: boolean;
}) {
  const { userId, limit = 20, offset = 0, milestonesOnly = false } = params;

  return db
    .select()
    .from(soulLedger)
    .where(
      milestonesOnly
        ? and(eq(soulLedger.userId, userId), eq(soulLedger.isMilestone, true))
        : eq(soulLedger.userId, userId)
    )
    .orderBy(desc(soulLedger.createdAt))
    .limit(limit)
    .offset(offset);
}
