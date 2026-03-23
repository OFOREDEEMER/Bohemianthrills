# Cursor Brief — Phase 4: Studio Landing
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 3 complete (Coherence Score engine running, Soul Ledger extended)

---

## What This Brief Covers

Replace the stub `/studio` page with the full Studio Landing — the creator's command center.

Layout (top to bottom):
1. **Dashboard strip** — Coherence Score band + trajectory + top stats + most recent Soul Ledger stamp
2. **Canvas section** — "What are you making today?" + recent/pinned drafts + New button
3. **Mini Analytics** — scrollable, expandable, mobile-friendly

This is the primary screen a creator sees when they enter Studio mode. It must feel like an atelier and command center — warm, purposeful, powerful, and alive.

Do not build beyond what is in this brief.

---

## Design Principles (Locked)

- **Feel:** Atelier + command center + alive. Warm, purposeful, powerful, responsive.
- **Whitespace:** Generous baseline. Adaptive to content density. Denser for builders, more open for poets (we approximate this with responsive layout for now — creator type adaptation comes in Phase 10).
- **Mobile:** Canvas = "Create" button only. Dashboard + analytics take the screen.
- **Return state:** Shows "what's waiting" — drafts, scheduled posts, recent activity.
- **Score display:** `◆ [Tier Name] · [Score]` format. Owner sees exact score. Public sees band only. Creator controls visibility.
- **Mode toggle:** Rendered by `StudioHeader` (already built). Do not re-implement here.

---

## Page Structure

### `src/app/(studio)/studio/page.tsx`

This is a **server component** — fetch data server-side, pass props to client components.

```
/studio
├── DashboardStrip (client component — animated score display)
│     ├── CoherenceBadge (score band + exact score for owner)
│     ├── TrajectoryLine (7-day delta sparkline or simple +/- indicator)
│     ├── TopStats (post count, total resonances, total anchors)
│     └── LatestLedgerStamp (most recent Soul Ledger entry label)
├── CanvasSection (client component)
│     ├── "What are you making today?" heading
│     ├── DraftsList (pinned first, then recent, up to 5 shown)
│     └── NewButton → href="/studio/content/new"
└── MiniAnalytics (client component)
      ├── Last 7 days resonances
      ├── Last 7 days amplifies
      ├── Top performing post (most resonances)
      └── "View full analytics" link → /studio/analytics (stub for now)
```

---

## Components to Create

All components live in `src/components/studio/`. Create this directory.

---

### `src/components/studio/CoherenceBadge.tsx`

```tsx
"use client";

type Props = {
  band: string;
  score?: string | null; // Only passed for owner — null hides exact score
  size?: "sm" | "md" | "lg";
};

const BAND_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  unscored: { bg: "bg-[var(--color-surface-raised)]", text: "text-[var(--color-text-tertiary)]", dot: "text-[var(--color-text-tertiary)]" },
  latent:   { bg: "bg-[var(--color-surface-raised)]", text: "text-[var(--color-text-secondary)]", dot: "text-[var(--color-text-secondary)]" },
  current:  { bg: "bg-amber-50 dark:bg-amber-950/20",  text: "text-amber-700 dark:text-amber-400",   dot: "text-amber-500" },
  kindled:  { bg: "bg-orange-50 dark:bg-orange-950/20", text: "text-orange-700 dark:text-orange-400", dot: "text-orange-500" },
  beacon:   { bg: "bg-violet-50 dark:bg-violet-950/20", text: "text-violet-700 dark:text-violet-400", dot: "text-violet-500" },
  luminant: { bg: "bg-yellow-50 dark:bg-yellow-900/20", text: "text-yellow-700 dark:text-yellow-300", dot: "text-yellow-500" },
};

const BAND_LABELS: Record<string, string> = {
  unscored: "Unscored",
  latent: "Latent",
  current: "Current",
  kindled: "Kindled",
  beacon: "Beacon",
  luminant: "Luminant",
};

export function CoherenceBadge({ band, score, size = "md" }: Props) {
  const colors = BAND_COLORS[band] ?? BAND_COLORS.unscored;
  const label = BAND_LABELS[band] ?? band;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs gap-1",
    md: "px-3 py-1 text-sm gap-1.5",
    lg: "px-4 py-1.5 text-base gap-2",
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${colors.bg} ${colors.text} ${sizeClasses}`}
    >
      <span className={colors.dot}>◆</span>
      <span>{label}</span>
      {score != null && (
        <span className="opacity-70">· {parseFloat(score).toFixed(1)}</span>
      )}
    </span>
  );
}
```

---

### `src/components/studio/TrajectoryIndicator.tsx`

```tsx
"use client";

type Props = {
  delta: number | null;
  direction: "rising" | "declining" | "stable" | null;
  days?: 7 | 30;
};

export function TrajectoryIndicator({ delta, direction, days = 7 }: Props) {
  if (delta === null || direction === null) {
    return (
      <span className="text-xs text-[var(--color-text-tertiary)]">
        Not enough data yet
      </span>
    );
  }

  const icon = direction === "rising" ? "↑" : direction === "declining" ? "↓" : "→";
  const colorClass =
    direction === "rising"
      ? "text-emerald-600 dark:text-emerald-400"
      : direction === "declining"
      ? "text-red-500 dark:text-red-400"
      : "text-[var(--color-text-tertiary)]";

  const absVal = Math.abs(delta).toFixed(1);

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${colorClass}`}>
      <span>{icon}</span>
      <span>{absVal} pts</span>
      <span className="text-[var(--color-text-tertiary)] font-normal">
        {days}d
      </span>
    </span>
  );
}
```

---

### `src/components/studio/DashboardStrip.tsx`

```tsx
"use client";

import { CoherenceBadge } from "./CoherenceBadge";
import { TrajectoryIndicator } from "./TrajectoryIndicator";

type Props = {
  score: {
    band: string;
    score?: string | null;
  } | null;
  trajectory: {
    delta: number;
    direction: "rising" | "declining" | "stable";
  } | null;
  stats: {
    postCount: number;
    resonanceCount: number;
    anchorCount: number;
  };
  latestLedgerStamp: {
    label: string;
    stampType: string;
    createdAt: Date;
  } | null;
};

export function DashboardStrip({ score, trajectory, stats, latestLedgerStamp }: Props) {
  return (
    <section className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] px-4 py-5 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Score row */}
        <div className="flex flex-wrap items-center gap-3">
          {score ? (
            <>
              <CoherenceBadge band={score.band} score={score.score ?? null} size="md" />
              <TrajectoryIndicator
                delta={trajectory?.delta ?? null}
                direction={trajectory?.direction ?? null}
                days={7}
              />
            </>
          ) : (
            <span className="text-sm text-[var(--color-text-tertiary)]">
              Publish your first post to begin your Coherence Score.
            </span>
          )}
        </div>

        {/* Stats row */}
        <div className="mt-4 flex flex-wrap gap-6">
          <Stat label="Posts" value={stats.postCount} />
          <Stat label="Resonances" value={stats.resonanceCount} />
          <Stat label="Anchors" value={stats.anchorCount} />
        </div>

        {/* Latest Soul Ledger stamp */}
        {latestLedgerStamp && (
          <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">
            Latest stamp:{" "}
            <span className="text-[var(--color-text-secondary)]">
              {latestLedgerStamp.label}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="text-lg font-semibold tabular-nums text-[var(--color-text-primary)]">
        {value.toLocaleString()}
      </span>
      <span className="text-xs text-[var(--color-text-tertiary)]">{label}</span>
    </div>
  );
}
```

---

### `src/components/studio/CanvasSection.tsx`

```tsx
"use client";

import Link from "next/link";

type Draft = {
  id: string;
  title: string | null;
  content: string | null;
  isPinned: boolean;
  updatedAt: Date;
};

type Props = {
  drafts: Draft[];
};

function draftPreview(draft: Draft): string {
  if (draft.title) return draft.title;
  if (draft.content) {
    // Strip HTML tags for preview
    const plain = draft.content.replace(/<[^>]*>/g, "").trim();
    return plain.length > 60 ? plain.slice(0, 60) + "…" : plain;
  }
  return "Untitled draft";
}

function timeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function CanvasSection({ drafts }: Props) {
  return (
    <section className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-[var(--color-text-primary)]">
            What are you making today?
          </h2>
          <Link
            href="/studio/content/new"
            className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity"
          >
            New
          </Link>
        </div>

        {/* Drafts */}
        {drafts.length > 0 ? (
          <div className="mt-6 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
              Drafts
            </p>
            {drafts.map((draft) => (
              <Link
                key={draft.id}
                href={`/studio/content/new?draft=${draft.id}`}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3 hover:bg-[var(--color-surface-overlay)] transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {draft.isPinned && (
                    <span className="shrink-0 text-[var(--color-text-tertiary)] text-xs">
                      📌
                    </span>
                  )}
                  <span className="truncate text-sm text-[var(--color-text-primary)]">
                    {draftPreview(draft)}
                  </span>
                </div>
                <span className="ml-4 shrink-0 text-xs text-[var(--color-text-tertiary)]">
                  {timeAgo(draft.updatedAt)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-sm text-[var(--color-text-tertiary)]">
            No drafts yet. Start writing — drafts save automatically.
          </p>
        )}
      </div>
    </section>
  );
}
```

---

### `src/components/studio/MiniAnalytics.tsx`

```tsx
"use client";

import Link from "next/link";

type Props = {
  last7Days: {
    resonances: number;
    amplifies: number;
    anchors: number;
  };
  topPost: {
    id: string;
    contentPreview: string;
    resonanceCount: number;
  } | null;
};

export function MiniAnalytics({ last7Days, topPost }: Props) {
  return (
    <section className="px-4 pb-10 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-[var(--color-text-primary)]">
              Last 7 days
            </h3>
            <Link
              href="/studio/analytics"
              className="text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] transition-colors"
            >
              Full analytics →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-4">
            <MiniStat label="Resonances" value={last7Days.resonances} />
            <MiniStat label="Amplifies" value={last7Days.amplifies} />
            <MiniStat label="Anchors" value={last7Days.anchors} />
          </div>

          {topPost && (
            <div className="mt-4 border-t border-[var(--color-border-subtle)] pt-4">
              <p className="text-xs text-[var(--color-text-tertiary)]">
                Top post this week
              </p>
              <p className="mt-1 truncate text-sm text-[var(--color-text-primary)]">
                {topPost.contentPreview}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {topPost.resonanceCount} resonances
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-lg font-semibold tabular-nums text-[var(--color-text-primary)]">
        {value}
      </p>
      <p className="text-xs text-[var(--color-text-tertiary)]">{label}</p>
    </div>
  );
}
```

---

## Updated Studio Page

### `src/app/(studio)/studio/page.tsx`

Replace the stub entirely:

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts, drafts, soulLedger, interactions } from "@/lib/db/schema";
import { getCoherenceScore, getScoreTrajectory } from "@/lib/coherence";
import { eq, desc, and, gte, sum } from "drizzle-orm";
import { DashboardStrip } from "@/components/studio/DashboardStrip";
import { CanvasSection } from "@/components/studio/CanvasSection";
import { MiniAnalytics } from "@/components/studio/MiniAnalytics";

export default async function StudioDashboardPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const userId = user.id;

  // Fetch coherence score + trajectory
  const [score, trajectory] = await Promise.all([
    getCoherenceScore(userId),
    getScoreTrajectory(userId, 7),
  ]);

  // Fetch post stats
  const allPosts = await db
    .select({
      resonanceCount: posts.resonanceCount,
      anchorCount: posts.anchorCount,
    })
    .from(posts)
    .where(and(eq(posts.authorId, userId), eq(posts.status, "published")));

  const stats = allPosts.reduce(
    (acc, p) => ({
      postCount: acc.postCount + 1,
      resonanceCount: acc.resonanceCount + (p.resonanceCount ?? 0),
      anchorCount: acc.anchorCount + (p.anchorCount ?? 0),
    }),
    { postCount: 0, resonanceCount: 0, anchorCount: 0 }
  );

  // Fetch latest Soul Ledger stamp
  const [latestStamp] = await db
    .select({ label: soulLedger.label, stampType: soulLedger.stampType, createdAt: soulLedger.createdAt })
    .from(soulLedger)
    .where(eq(soulLedger.userId, userId))
    .orderBy(desc(soulLedger.createdAt))
    .limit(1);

  // Fetch drafts (pinned first, then by updatedAt desc, max 5)
  const recentDrafts = await db
    .select({
      id: drafts.id,
      title: drafts.title,
      content: drafts.content,
      isPinned: drafts.isPinned,
      updatedAt: drafts.updatedAt,
    })
    .from(drafts)
    .where(eq(drafts.authorId, userId))
    .orderBy(desc(drafts.isPinned), desc(drafts.updatedAt))
    .limit(5);

  // Fetch last-7-days interaction counts
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentInteractions = await db
    .select({ type: interactions.type })
    .from(interactions)
    .innerJoin(posts, eq(interactions.postId, posts.id))
    .where(
      and(
        eq(posts.authorId, userId),
        gte(interactions.createdAt, sevenDaysAgo)
      )
    );

  const last7Days = recentInteractions.reduce(
    (acc, i) => ({
      resonances: acc.resonances + (i.type === "RESONATE" ? 1 : 0),
      amplifies: acc.amplifies + (i.type === "AMPLIFY" ? 1 : 0),
      anchors: acc.anchors + (i.type === "ANCHOR" ? 1 : 0),
    }),
    { resonances: 0, amplifies: 0, anchors: 0 }
  );

  // Top post (all time, most resonances)
  const [topPostRow] = await db
    .select({
      id: posts.id,
      content: posts.content,
      resonanceCount: posts.resonanceCount,
    })
    .from(posts)
    .where(and(eq(posts.authorId, userId), eq(posts.status, "published")))
    .orderBy(desc(posts.resonanceCount))
    .limit(1);

  const topPost = topPostRow
    ? {
        id: topPostRow.id,
        contentPreview:
          topPostRow.content.replace(/<[^>]*>/g, "").trim().slice(0, 80) +
          (topPostRow.content.length > 80 ? "…" : ""),
        resonanceCount: topPostRow.resonanceCount,
      }
    : null;

  return (
    <div>
      <DashboardStrip
        score={
          score
            ? { band: score.band, score: score.score as string | null }
            : null
        }
        trajectory={trajectory}
        stats={stats}
        latestLedgerStamp={latestStamp ?? null}
      />
      <CanvasSection drafts={recentDrafts} />
      <MiniAnalytics last7Days={last7Days} topPost={topPost} />
    </div>
  );
}
```

---

## Mobile Layout

The Studio Landing page must be responsive at all breakpoints.

- `DashboardStrip`: Stacks vertically on mobile. Stats row wraps.
- `CanvasSection`: Full width. "New" button prominent. Drafts list full width.
- `MiniAnalytics`: Grid collapses to 2 or 1 column on small screens.

Tailwind breakpoints (`sm:`, `lg:`) handle this. Make sure all grid classes have mobile-first defaults.

---

## Stub Analytics Route

Create this file so the "Full analytics →" link doesn't 404:

### `src/app/(studio)/studio/analytics/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function StudioAnalyticsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Analytics
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
        Full analytics coming soon.
      </p>
    </div>
  );
}
```

---

## File Checklist

**New files:**
- [ ] `src/components/studio/CoherenceBadge.tsx`
- [ ] `src/components/studio/TrajectoryIndicator.tsx`
- [ ] `src/components/studio/DashboardStrip.tsx`
- [ ] `src/components/studio/CanvasSection.tsx`
- [ ] `src/components/studio/MiniAnalytics.tsx`
- [ ] `src/app/(studio)/studio/analytics/page.tsx` (stub)

**Updated files:**
- [ ] `src/app/(studio)/studio/page.tsx` — replace stub with full dashboard

---

## Verification

1. Navigate to `/studio` while authenticated
2. Dashboard strip shows:
   - `◆ Latent` badge (before any posts) or correct band after posts
   - Trajectory indicator ("Not enough data yet" is correct before activity)
   - Post count, resonance count, anchor count
3. Canvas section shows "What are you making today?" + any saved drafts
4. "New" button links to `/studio/content/new`
5. Draft cards link to `/studio/content/new?draft=[id]`
6. Mini Analytics shows 7-day interaction counts
7. "Full analytics →" links to `/studio/analytics` stub (no 404)
8. Mobile (375px): stacks correctly, no horizontal overflow
9. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No score breakdown panel — Phase 6 (Score Dashboard)
- No full analytics page beyond the stub — post-Phase 6
- No Soul Ledger section in Studio — lives on profile page (Phase 5)
- No attunement activity feed — Phase 7
- No creator type navigation adaptation — Phase 10
- No Light sidebar integration — post-Phase 2 feature (already specced in Phase 2)
