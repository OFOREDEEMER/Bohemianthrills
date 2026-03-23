# Cursor Brief — Phase 6: Score Dashboard
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 5 complete (Full Profile live)

---

## What This Brief Covers

Build the Score Dashboard — the creator's private view of their full Coherence Score, all 12 dimensions, trajectory history, and event log.

This is **owner-only**. It lives in the Studio shell at `/studio/score`. It is never shown to other users — not even the exact score, only the band is public (controlled by Phase 5 profile settings).

**What the dashboard shows:**
1. Current band (`◆ Current`) + exact score (e.g. `◆ Current · 52.4`)
2. Trajectory chart — score movement over 7 days and 30 days (text-based, no chart library)
3. 12 dimension breakdown — each dimension as a labeled progress bar
4. Inactive dimensions shown as dimmed with "Activates when [condition]"
5. Event history — last 50 scored events with type, delta, and date
6. Explanation panel — what each dimension means (expandable)

This surface is framed as **insight**, not judgment. The platform helps the creator understand their creative practice — it does not grade them.

Do not build beyond what is in this brief.

---

## Design Principles (Locked)

- **Score framing:** The score reflects creative coherence and conduct — not popularity. Frame the UI copy accordingly.
- **Dimension weights:** Never shown. Equal baseline stated, but actual weights stay hidden.
- **Algorithm:** Never described. The dimension descriptions explain what signals matter, not how they combine.
- **Inactive dimensions:** Hidden until they apply (Commerce Integrity requires a store; Cross-Platform Alignment requires connected platforms). Show dimmed placeholder, not the full bar.
- **Repair Index:** "Modest boost — not gameable." UI copy must reflect this.
- **Band display:** `◆ [Band Name] · [Score]` for owner. Never show score to others.

---

## Route

### `src/app/(studio)/studio/score/page.tsx`

New route. Auth-gated. Owner only.

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getCoherenceScore, getScoreTrajectory, BANDS } from "@/lib/coherence";
import { db } from "@/lib/db";
import { coherenceEvents } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { ScoreDashboard } from "@/components/score/ScoreDashboard";

export const metadata = { title: "Coherence Score — Studio" };

export default async function ScorePage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [score, trajectory7, trajectory30] = await Promise.all([
    getCoherenceScore(user.id),
    getScoreTrajectory(user.id, 7),
    getScoreTrajectory(user.id, 30),
  ]);

  const recentEvents = await db
    .select({
      id: coherenceEvents.id,
      eventType: coherenceEvents.eventType,
      dimension: coherenceEvents.dimension,
      scoreDelta: coherenceEvents.scoreDelta,
      scoreAfter: coherenceEvents.scoreAfter,
      bandBefore: coherenceEvents.bandBefore,
      bandAfter: coherenceEvents.bandAfter,
      occurredAt: coherenceEvents.occurredAt,
    })
    .from(coherenceEvents)
    .where(eq(coherenceEvents.userId, user.id))
    .orderBy(desc(coherenceEvents.occurredAt))
    .limit(50);

  return (
    <ScoreDashboard
      score={score}
      trajectory7={trajectory7}
      trajectory30={trajectory30}
      recentEvents={recentEvents}
    />
  );
}
```

---

## Score Dashboard Component

### `src/components/score/ScoreDashboard.tsx`

```tsx
"use client";

import { CoherenceBadge } from "@/components/studio/CoherenceBadge";
import { TrajectoryIndicator } from "@/components/studio/TrajectoryIndicator";
import { DimensionBreakdown } from "./DimensionBreakdown";
import { ScoreEventLog } from "./ScoreEventLog";
import { ScoreExplainer } from "./ScoreExplainer";

type ScoreRow = {
  band: string;
  score: string | unknown;
  dimContentCoherence: string | unknown | null;
  dimClarity: string | unknown | null;
  dimInnovation: string | unknown | null;
  dimCreativeConsistency: string | unknown | null;
  dimCoCreativeBalance: string | unknown | null;
  dimCommunityConduct: string | unknown | null;
  dimCommerceIntegrity: string | unknown | null;
  dimDepthOfSignal: string | unknown | null;
  dimOriginality: string | unknown | null;
  dimRepairIndex: string | unknown | null;
  dimPresenceConsistency: string | unknown | null;
  dimCrossPlatformAlignment: string | unknown | null;
};

type Trajectory = {
  delta: number;
  direction: "rising" | "declining" | "stable";
} | null;

type Event = {
  id: string;
  eventType: string;
  dimension: string | null;
  scoreDelta: string | unknown;
  scoreAfter: string | unknown;
  bandBefore: string | null;
  bandAfter: string | null;
  occurredAt: Date;
};

type Props = {
  score: ScoreRow | null;
  trajectory7: Trajectory;
  trajectory30: Trajectory;
  recentEvents: Event[];
};

export function ScoreDashboard({ score, trajectory7, trajectory30, recentEvents }: Props) {
  const scoreVal = score ? parseFloat(score.score as string) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 space-y-10">

      {/* Header */}
      <div>
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          Coherence Score
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-tertiary)]">
          Your creative practice, reflected back. Visible only to you.
        </p>
      </div>

      {/* Score card */}
      {score ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-6">
          <div className="flex flex-wrap items-center gap-4">
            <CoherenceBadge band={score.band} score={score.score as string} size="lg" />
            <div className="flex gap-4">
              <div className="flex flex-col">
                <span className="text-xs text-[var(--color-text-tertiary)]">7 days</span>
                <TrajectoryIndicator
                  delta={trajectory7?.delta ?? null}
                  direction={trajectory7?.direction ?? null}
                  days={7}
                />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-[var(--color-text-tertiary)]">30 days</span>
                <TrajectoryIndicator
                  delta={trajectory30?.delta ?? null}
                  direction={trajectory30?.direction ?? null}
                  days={30}
                />
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-[var(--color-text-tertiary)]">
            Score: {scoreVal?.toFixed(1)} / 100 · Updates in real time
          </p>
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-6">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Publish your first post to begin your Coherence Score. The score builds from your creative output and platform presence over time.
          </p>
        </div>
      )}

      {/* Dimension breakdown */}
      {score && (
        <section>
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Dimensions
          </h2>
          <DimensionBreakdown score={score} />
        </section>
      )}

      {/* Event log */}
      {recentEvents.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Recent activity
          </h2>
          <ScoreEventLog events={recentEvents} />
        </section>
      )}

      {/* Explainer */}
      <section>
        <ScoreExplainer />
      </section>

    </div>
  );
}
```

---

### `src/components/score/DimensionBreakdown.tsx`

```tsx
"use client";

import { useState } from "react";

type DimDef = {
  key: string;
  label: string;
  description: string;
  activationNote?: string; // If set, dimension is shown as inactive with this note
};

const DIMENSIONS: DimDef[] = [
  {
    key: "dimContentCoherence",
    label: "Content Coherence",
    description: "How consistently your posts reflect a coherent creative identity. Builds from patterns across your body of work.",
  },
  {
    key: "dimClarity",
    label: "Clarity",
    description: "The precision and intentionality of your expression. Posts that communicate clearly with purpose score higher.",
  },
  {
    key: "dimInnovation",
    label: "Innovation",
    description: "How often your work introduces fresh ideas, forms, or perspectives relative to your own prior posts.",
  },
  {
    key: "dimCreativeConsistency",
    label: "Creative Consistency",
    description: "The regularity and reliability of your creative output. Not frequency alone — but consistent signal.",
  },
  {
    key: "dimCoCreativeBalance",
    label: "Co-Creative Balance",
    description: "The relationship between human-authored and AI-assisted work in your output. Balance is rewarded; full automation is noted.",
  },
  {
    key: "dimCommunityConduct",
    label: "Community Conduct",
    description: "How you engage within the platform. Resonates, anchors, and constructive presence build this dimension.",
  },
  {
    key: "dimCommerceIntegrity",
    label: "Commerce Integrity",
    description: "Activates when you have a store or offer products. Reflects alignment between creative identity and commercial practice.",
    activationNote: "Activates when you open a store",
  },
  {
    key: "dimDepthOfSignal",
    label: "Depth of Signal",
    description: "The richness and resonance of what you publish. Community engagement (resonates, anchors) reflects this back.",
  },
  {
    key: "dimOriginality",
    label: "Originality",
    description: "Assessed through content hashing and pattern analysis. Your voice, distinct from the noise.",
  },
  {
    key: "dimRepairIndex",
    label: "Repair Index",
    description: "A modest positive signal when you publicly acknowledge and repair conduct. Not gameable — capped contribution by design.",
  },
  {
    key: "dimPresenceConsistency",
    label: "Presence Consistency",
    description: "The steadiness of your creative presence over time. Gaps are noted; sustained presence compounds.",
  },
  {
    key: "dimCrossPlatformAlignment",
    label: "Cross-Platform Alignment",
    description: "Activates when you connect external platforms. Reflects consistency of creative identity across your presence.",
    activationNote: "Activates when you connect external platforms",
  },
];

type Props = {
  score: Record<string, unknown>;
};

export function DimensionBreakdown({ score }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {DIMENSIONS.map((dim) => {
        const rawVal = score[dim.key];
        const val = rawVal != null ? parseFloat(rawVal as string) : null;
        const isActive = !dim.activationNote;
        const isOpen = expanded === dim.key;

        return (
          <div key={dim.key}>
            <button
              onClick={() => setExpanded(isOpen ? null : dim.key)}
              className="w-full text-left"
              aria-expanded={isOpen}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`text-sm ${
                    isActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-tertiary)]"
                  }`}
                >
                  {dim.label}
                  {!isActive && (
                    <span className="ml-2 text-xs opacity-60">{dim.activationNote}</span>
                  )}
                </span>
                {isActive && val != null ? (
                  <span className="shrink-0 font-mono text-xs text-[var(--color-text-tertiary)]">
                    {val.toFixed(1)}
                  </span>
                ) : (
                  <span className="shrink-0 font-mono text-xs text-[var(--color-text-tertiary)]">
                    —
                  </span>
                )}
              </div>
              {isActive && (
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--color-surface-overlay)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-accent)] transition-all"
                    style={{ width: `${val ?? 0}%` }}
                  />
                </div>
              )}
            </button>
            {isOpen && (
              <p className="mt-2 pl-0 text-xs text-[var(--color-text-tertiary)] leading-relaxed">
                {dim.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

---

### `src/components/score/ScoreEventLog.tsx`

```tsx
import { formatRelativeTime } from "@/lib/relative-time";

type Event = {
  id: string;
  eventType: string;
  dimension: string | null;
  scoreDelta: unknown;
  scoreAfter: unknown;
  occurredAt: Date;
};

const EVENT_LABELS: Record<string, string> = {
  post_published: "Post published",
  post_published_depth: "Depth signal",
  resonate_received: "Resonance received",
  anchor_received: "Anchor received",
  block_received: "Conduct flag",
  repair_acknowledged: "Repair acknowledged",
  band_crossed: "Band crossed",
};

const DIM_LABELS: Record<string, string> = {
  dimContentCoherence: "Content Coherence",
  dimClarity: "Clarity",
  dimInnovation: "Innovation",
  dimCreativeConsistency: "Creative Consistency",
  dimCoCreativeBalance: "Co-Creative Balance",
  dimCommunityConduct: "Community Conduct",
  dimCommerceIntegrity: "Commerce Integrity",
  dimDepthOfSignal: "Depth of Signal",
  dimOriginality: "Originality",
  dimRepairIndex: "Repair Index",
  dimPresenceConsistency: "Presence Consistency",
  dimCrossPlatformAlignment: "Cross-Platform Alignment",
};

export function ScoreEventLog({ events }: { events: Event[] }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] divide-y divide-[var(--color-border-subtle)]">
      {events.map((event) => {
        const delta = parseFloat(event.scoreDelta as string);
        const isPositive = delta >= 0;
        return (
          <div key={event.id} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="text-sm text-[var(--color-text-primary)]">
                {EVENT_LABELS[event.eventType] ?? event.eventType}
              </p>
              {event.dimension && (
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  {DIM_LABELS[event.dimension] ?? event.dimension}
                </p>
              )}
              <p className="font-mono text-xs text-[var(--color-text-tertiary)]">
                {formatRelativeTime(event.occurredAt.toISOString())}
              </p>
            </div>
            <span
              className={`shrink-0 font-mono text-sm font-medium ${
                isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-500 dark:text-red-400"
              }`}
            >
              {isPositive ? "+" : ""}{delta.toFixed(1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
```

---

### `src/components/score/ScoreExplainer.tsx`

```tsx
"use client";

import { useState } from "react";

export function ScoreExplainer() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)]">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span className="text-sm font-medium text-[var(--color-text-primary)]">
          How the Coherence Score works
        </span>
        <span className="text-[var(--color-text-tertiary)] text-sm">
          {open ? "↑" : "↓"}
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--color-border-subtle)] px-5 py-4 space-y-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
          <p>
            The Coherence Score reflects the quality and consistency of your creative practice on this platform — not your popularity.
          </p>
          <p>
            It is composed of 12 dimensions, each measuring a different aspect of creative integrity. Dimensions are weighted equally at baseline, with slight adjustments based on your creator type. The exact weighting is not shown — the platform doesn't reward optimization.
          </p>
          <p>
            The score updates in real time as you publish, interact, and build your presence. It cannot be gamed. Chasing the score is less effective than simply creating consistently with care.
          </p>
          <p>
            The Repair Index rewards public acknowledgment of conduct — modestly, with a cap. It is designed to make repair meaningful, not profitable.
          </p>
          <p>
            Post deletion does not erase score history. Events are recorded in your integrity record and persist even if the original content is removed.
          </p>
          <p className="text-[var(--color-text-tertiary)] text-xs">
            Your score is private. The band — Latent, Current, Kindled, Beacon, or Luminant — is visible to others only if you choose to show it.
          </p>
        </div>
      )}
    </div>
  );
}
```

---

## Add Score Link to StudioNav

### `src/components/layout/StudioNav.tsx`

Add a "Score" nav item linking to `/studio/score`. Find the nav items list and add:

```tsx
{ href: "/studio/score", label: "Score" }
```

Place it after "Studio" and before "Settings" in the nav order.

---

## File Checklist

**New files:**
- [ ] `src/app/(studio)/studio/score/page.tsx`
- [ ] `src/components/score/ScoreDashboard.tsx`
- [ ] `src/components/score/DimensionBreakdown.tsx`
- [ ] `src/components/score/ScoreEventLog.tsx`
- [ ] `src/components/score/ScoreExplainer.tsx`

**Updated files:**
- [ ] `src/components/layout/StudioNav.tsx` — add Score link

---

## Verification

1. Sign in and navigate to `/studio/score`
2. Score card shows band badge + exact score + 7-day and 30-day trajectory
3. If no score exists: "Publish your first post" message shown
4. 12 dimension bars render: active ones show value, inactive ones show activation note
5. Clicking a dimension label expands its description
6. Event log shows scored events with +/- delta and timestamp
7. "How the Coherence Score works" expander opens/closes
8. Non-authenticated user hitting `/studio/score` → redirect to sign-in
9. Visiting someone else's `/studio/score` is not possible (score route is studio-only, no userId in URL)
10. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No public score breakdown — score breakdown is owner-only by design
- No score comparison between creators
- No score leaderboard
- No manual score recalibration
- No chart library — text-based trajectory only (sparkline charts come in post-launch polish)
- No export of score data — covered in Phase 9 (Settings/Data Export)
