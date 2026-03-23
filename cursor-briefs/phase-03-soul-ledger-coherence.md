# Cursor Brief — Phase 3: Soul Ledger + Coherence Score Foundation
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 2 complete and verified (Composer upgraded, drafts working, MinIO running)

---

## What This Brief Covers

1. Soul Ledger — complete event library with all stamp types
2. Soul Ledger API routes — fetch, paginate, visibility control
3. Coherence Score engine — event-driven scoring for 12 dimensions
4. Band calculation — automatic tier assignment (Latent → Luminant)
5. Score API routes — fetch current score, fetch event history
6. Score initialization — create `coherence_scores` row on account creation
7. Trajectory calculation — 7-day and 30-day delta helpers
8. Band crossing detection — fires `band_crossed` Soul Ledger stamp automatically

Do not build any UI in this phase. UI comes in Phase 4 (Studio Landing) and Phase 6 (Score Dashboard). This phase is pure backend: library functions + API routes only.

Do not build beyond what is in this brief.

---

## Soul Ledger Library

### `src/lib/soul-ledger.ts`

This file likely already exists from Phase 2 with `stampContentPublished()` and `stampAccountCreated()`. Extend it — do not rewrite existing stamps.

Add the following exported functions. All stamps are INSERT-only — never update or delete from `soul_ledger`.

```typescript
import { createHash } from "crypto";
import { db } from "@/lib/db";
import { soulLedger } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// Already exists from Phase 2 — preserve:
// export async function stampContentPublished(...)
// export async function stampAccountCreated(...)

/**
 * Fired when a creator reaches a new Coherence Score band.
 * bandBefore: the band they were in. bandAfter: the new band they've entered.
 */
export async function stampBandCrossed(params: {
  userId: string;
  bandBefore: string;
  bandAfter: string;
  score: number;
}): Promise<void> {
  const bandLabels: Record<string, string> = {
    latent: "Latent",
    current: "Current",
    kindled: "Kindled",
    beacon: "Beacon",
    luminant: "Luminant",
  };

  await db.insert(soulLedger).values({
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
 * Modest positive signal in Repair Index dimension.
 */
export async function stampRepairAcknowledged(params: {
  userId: string;
  note?: string;
}): Promise<void> {
  await db.insert(soulLedger).values({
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
 * Fetch Soul Ledger entries for a user.
 * Respects visibility: "public" = anyone, "attunement_only" = attuned only (caller checks),
 * "private" = creator only (caller checks).
 * Returns entries in reverse chronological order.
 */
export async function getLedgerEntries(params: {
  userId: string;
  limit?: number;
  offset?: number;
  milestonesOnly?: boolean;
}) {
  const { userId, limit = 20, offset = 0, milestonesOnly = false } = params;

  const query = db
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

  return query;
}
```

**Required imports to add at top of soul-ledger.ts:**
```typescript
import { and, desc } from "drizzle-orm";
```

---

## Coherence Score Engine

### `src/lib/coherence.ts`

Create this file. This is the scoring engine. It processes events, updates dimensions, recalculates totals, detects band crossings, and fires Soul Ledger stamps when milestones are hit.

```typescript
"use server"; // Only call from server contexts

import { db } from "@/lib/db";
import { coherenceScores, coherenceEvents } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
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

export function scoreToBand(score: number): CoherenceBand {
  if (score >= 90) return "luminant";
  if (score >= 75) return "beacon";
  if (score >= 60) return "kindled";
  if (score >= 40) return "current";
  return "latent";
}

// ─── Score Initialization ─────────────────────────────────────────────────────

/**
 * Creates the coherence_scores row for a new user.
 * Called from the sign-up action — once only.
 * Starting score: 30.00 (Latent band). No dimensions set yet.
 */
export async function initializeCoherenceScore(userId: string): Promise<void> {
  await db
    .insert(coherenceScores)
    .values({
      userId,
      score: "30.00",
      band: "unscored",
    })
    .onConflictDoNothing(); // Idempotent — safe to call twice
}

// ─── Core Score Update ────────────────────────────────────────────────────────

/**
 * Applies a score delta to a specific dimension (or globally) and recalculates
 * the total score. Detects band crossings and score milestones.
 *
 * @param userId       - The creator receiving the score event
 * @param eventType    - Machine-readable event label (e.g. "post_published", "resonate_received")
 * @param delta        - Score change (+/-). Use small values: +0.5, -1.0, +2.0 etc.
 * @param dimension    - Optional: which dimension this affects. Null = global/composite.
 * @param referenceId  - Optional: post ID, interaction ID, etc.
 * @param referenceType - Optional: "post", "interaction", etc.
 * @param metadata     - Optional: any extra context to store
 */
export async function applyCoherenceEvent(params: {
  userId: string;
  eventType: string;
  delta: number;
  dimension?: DimensionKey | null;
  referenceId?: string;
  referenceType?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const { userId, eventType, delta, dimension, referenceId, referenceType, metadata } = params;

  // Fetch current score row
  const [current] = await db
    .select()
    .from(coherenceScores)
    .where(eq(coherenceScores.userId, userId))
    .limit(1);

  if (!current) {
    // Auto-initialize if missing — shouldn't happen after sign-up but defensive
    await initializeCoherenceScore(userId);
    return applyCoherenceEvent(params);
  }

  const prevScore = parseFloat(current.score as string);
  const prevBand = current.band as CoherenceBand;

  // Apply delta, clamp to [0, 100]
  const newRawScore = prevScore + delta;
  const newScore = Math.max(0, Math.min(100, newRawScore));
  const newBand = scoreToBand(newScore);

  // Update dimension value (if specified)
  const dimUpdate: Record<string, string | null> = {};
  if (dimension) {
    const prevDimValue = current[dimension as keyof typeof current];
    const prevDim = prevDimValue != null ? parseFloat(prevDimValue as string) : 50;
    const newDim = Math.max(0, Math.min(100, prevDim + delta));
    dimUpdate[dimension] = newDim.toFixed(2);
  }

  // Update score row
  await db
    .update(coherenceScores)
    .set({
      score: newScore.toFixed(2),
      band: newBand === "unscored" ? "latent" : newBand,
      ...dimUpdate,
      calculatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(coherenceScores.userId, userId));

  // Record the event in coherence_events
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

  // Detect band crossing
  if (newBand !== prevBand && newBand !== "unscored") {
    await stampBandCrossed({
      userId,
      bandBefore: prevBand,
      bandAfter: newBand,
      score: newScore,
    });
  }

  // Detect score milestones
  for (const milestone of SCORE_MILESTONES) {
    if (prevScore < milestone && newScore >= milestone) {
      await stampIntegrityMilestone({ userId, score: newScore, milestone });
    }
  }
}

// ─── Preset Event Helpers ─────────────────────────────────────────────────────
// These are the named events the platform fires. Import and call these from
// feature actions — never call applyCoherenceEvent directly in feature code.

/** +0.8 on Content Coherence + Depth of Signal when a post is published */
export async function scorePostPublished(params: {
  userId: string;
  postId: string;
  contentMode: "HUMAN" | "CO_CREATION" | "AI";
}): Promise<void> {
  const delta = params.contentMode === "HUMAN" ? 0.8 : params.contentMode === "CO_CREATION" ? 0.5 : 0.3;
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

/** +0.3 per resonate received (Depth of Signal) */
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

/** +0.5 per anchor (Community Conduct) */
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

/** -1.0 on Community Conduct when a creator is blocked by another */
export async function scoreBlockReceived(params: {
  userId: string;
}): Promise<void> {
  await applyCoherenceEvent({
    userId: params.userId,
    eventType: "block_received",
    delta: -1.0,
    dimension: "dimCommunityConduct",
  });
}

/** +2.0 on Repair Index (capped contribution — not gameable by design) */
export async function scoreRepairAcknowledged(params: {
  userId: string;
}): Promise<void> {
  // Check how many repair events have been recorded — cap contribution at 5 total
  const repairEvents = await db
    .select()
    .from(coherenceEvents)
    .where(
      and(
        eq(coherenceEvents.userId, params.userId),
        eq(coherenceEvents.eventType, "repair_acknowledged")
      )
    );

  if (repairEvents.length >= 5) return; // Already at cap — no further score boost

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

/**
 * Returns the score delta over the last N days.
 * Positive = rising, negative = declining, null = not enough data.
 */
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
    (sum, e) => sum + parseFloat(e.scoreDelta as string),
    0
  );

  return {
    delta: parseFloat(totalDelta.toFixed(2)),
    direction:
      totalDelta > 0.5 ? "rising" : totalDelta < -0.5 ? "declining" : "stable",
  };
}
```

**Required imports to add to coherence.ts:**
```typescript
import { and, eq, gte } from "drizzle-orm";
```

---

## Wire scorePostPublished into publishSignal

### `src/app/(studio)/studio/content/new/actions.ts`

After Phase 2, this file handles publishing. Add Soul Ledger + Coherence Score calls.

Find the `publishSignal` function. After the `db.insert(posts)` call, add:

```typescript
import { scorePostPublished } from "@/lib/coherence";

// After the db.insert(posts) call:
const [insertedPost] = await db
  .insert(posts)
  .values({
    authorId: user.id,
    content: clean,
    contentMode: parsed.data.contentMode,
    visibility: parsed.data.visibility,
    contentHash: contentHash, // from Phase 2
  })
  .returning({ id: posts.id });

// Fire scoring (non-blocking — don't let score failures break publishing)
if (insertedPost?.id) {
  await scorePostPublished({
    userId: user.id,
    postId: insertedPost.id,
    contentMode: parsed.data.contentMode,
  }).catch(() => {}); // Silent failure — score is best-effort
}
```

**Important:** If Phase 2 already has a Soul Ledger `stampContentPublished()` call after publish, keep it. Add `scorePostPublished()` alongside it, not replacing it.

---

## Wire initializeCoherenceScore into sign-up

### `src/app/(marketing)/(auth)/sign-up/actions.ts` (or wherever the sign-up action lives)

Find the sign-up action. After the user row is inserted, add:

```typescript
import { initializeCoherenceScore } from "@/lib/coherence";

// After db.insert(users)...:
await initializeCoherenceScore(newUser.id).catch(() => {}); // Silent failure
```

---

## Soul Ledger API Routes

### `src/app/api/ledger/[userId]/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, soulLedger } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  const { user: sessionUser } = await getSession();
  const { userId } = params;

  // Fetch target user to check ledger visibility setting
  const [targetUser] = await db
    .select({ ledgerVisible: users.ledgerVisible })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const isOwner = sessionUser?.id === userId;

  // Visibility gate
  if (!isOwner) {
    if (targetUser.ledgerVisible === "private") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (targetUser.ledgerVisible === "attunement_only") {
      // For now: treat as forbidden if not owner. Attunement check added in Phase 7.
      if (!sessionUser) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      // TODO Phase 7: check attunement relationship
    }
  }

  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "20"), 50);
  const offset = parseInt(url.searchParams.get("offset") ?? "0");
  const milestonesOnly = url.searchParams.get("milestones") === "true";

  const entries = await db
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

  return NextResponse.json({ entries });
}
```

---

## Score API Routes

### `src/app/api/score/[userId]/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getCoherenceScore, getScoreTrajectory } from "@/lib/coherence";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  const { user: sessionUser } = await getSession();
  const { userId } = params;
  const isOwner = sessionUser?.id === userId;

  // Fetch target user visibility setting
  const [targetUser] = await db
    .select({ scoreVisible: users.scoreVisible })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const score = await getCoherenceScore(userId);
  if (!score) {
    return NextResponse.json({ score: null });
  }

  // Non-owner: only return band if score is visible. Never return exact score or dimensions.
  if (!isOwner) {
    if (!targetUser.scoreVisible) {
      return NextResponse.json({ score: null }); // Hidden
    }
    return NextResponse.json({
      score: {
        band: score.band,
        // Exact score and dimensions are private — owner only
      },
    });
  }

  // Owner: full score + trajectory
  const url = new URL(req.url);
  const trajectoryDays = url.searchParams.get("trajectory") === "30" ? 30 : 7;
  const trajectory = await getScoreTrajectory(userId, trajectoryDays);

  return NextResponse.json({
    score: {
      band: score.band,
      score: score.score,
      dimensions: {
        contentCoherence: score.dimContentCoherence,
        clarity: score.dimClarity,
        innovation: score.dimInnovation,
        creativeConsistency: score.dimCreativeConsistency,
        coCreativeBalance: score.dimCoCreativeBalance,
        communityConduct: score.dimCommunityConduct,
        commerceIntegrity: score.dimCommerceIntegrity,
        depthOfSignal: score.dimDepthOfSignal,
        originality: score.dimOriginality,
        repairIndex: score.dimRepairIndex,
        presenceConsistency: score.dimPresenceConsistency,
        crossPlatformAlignment: score.dimCrossPlatformAlignment,
      },
      calculatedAt: score.calculatedAt,
    },
    trajectory,
  });
}
```

### `src/app/api/score/[userId]/events/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { coherenceEvents } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

// Only the owner can see their score event history
export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  const { user: sessionUser } = await getSession();
  if (!sessionUser || sessionUser.id !== params.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "50"), 100);
  const offset = parseInt(url.searchParams.get("offset") ?? "0");

  const events = await db
    .select()
    .from(coherenceEvents)
    .where(eq(coherenceEvents.userId, params.userId))
    .orderBy(desc(coherenceEvents.occurredAt))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ events });
}
```

---

## File Checklist

After completing this phase, these files must exist or be updated:

**New files:**
- [ ] `src/lib/coherence.ts` — Full scoring engine
- [ ] `src/app/api/ledger/[userId]/route.ts` — Soul Ledger API
- [ ] `src/app/api/score/[userId]/route.ts` — Score API (band public, full score owner only)
- [ ] `src/app/api/score/[userId]/events/route.ts` — Score events API (owner only)

**Updated files:**
- [ ] `src/lib/soul-ledger.ts` — Extended with new stamp types
- [ ] `src/app/(studio)/studio/content/new/actions.ts` — Wired to `scorePostPublished()`
- [ ] `src/app/(marketing)/(auth)/sign-up/actions.ts` — Wired to `initializeCoherenceScore()`

---

## Verification — Do Before Marking Phase Complete

1. Sign up a new account → confirm `coherence_scores` row created with score=30, band=`unscored`
2. Publish a post → confirm:
   - `coherence_events` has 2 new rows (post_published + post_published_depth)
   - `coherence_scores.score` increased
   - `soul_ledger` has a `content_published` stamp (from Phase 2)
3. Call `GET /api/score/[userId]` as owner → returns score + all dimensions + trajectory
4. Call `GET /api/score/[userId]` as non-owner → returns band only (no exact score)
5. Call `GET /api/ledger/[userId]` → returns stamped entries in reverse order
6. Publish enough posts to cross a band threshold → confirm `band_crossed` stamp appears in Soul Ledger
7. TypeScript: `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No score UI widgets — Phase 4 (Studio Landing) and Phase 6 (Score Dashboard)
- No Soul Ledger profile section — Phase 5 (Full Profile)
- No admin score override tools
- No manual scoring endpoints
- No cross-platform alignment scoring (requires connected platforms — Phase 9)
- No commerce integrity scoring (requires store — post-launch)
