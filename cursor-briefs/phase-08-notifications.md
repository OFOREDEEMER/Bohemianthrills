# Cursor Brief — Phase 8: Notifications
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 7 complete (Content Management + interactions live)

---

## What This Brief Covers

Build the full in-app notification system.

**What gets built:**
1. Notification creation — triggered from interaction, attunement, and score events
2. Bell icon in nav — shows unread count badge
3. Notification drawer/page — `/notifications` — shows all notifications grouped by priority
4. Mark-as-read — on view, on click
5. Batch notifications — when same event fires repeatedly, batch into one count
6. Auto-digest threshold — when unread count exceeds 50, switch to digest summary
7. 30-day expiry — notifications auto-cleared after 30 days
8. Email notification preferences stub — opt-in toggle in settings (emails not actually sent yet — infrastructure only)

Do not build beyond what is in this brief.

---

## Design Principles (Locked)

- **Grouping:** High-signal vs volume. High-signal = band crossings, milestones, first resonance on a new post. Volume = individual resonances beyond the first.
- **Resonates:** First on a new post = individual notification. Subsequent = batched.
- **Email:** Off by default. Creator opts in. Emails are not sent in this phase — just the preference toggle. Email sending infrastructure comes post-launch.
- **Push:** Off until creator enables. Not built in this phase.
- **Read state:** Marked read on view.
- **History:** 30 days then cleared.
- **Auto-digest:** Auto-switch to single digest notification when unread count exceeds 50.
- **Bell icon:** In `StudioHeader` and `SignalHeader`.
- **In-app:** Bell icon + inline cards in feed (feed inline comes in a later polish pass — just the drawer/page for now).

---

## Notification Library

### `src/lib/notifications.ts`

Create this file. All notification creation goes through this library — never insert directly into the `notifications` table from feature code.

```typescript
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";

export type NotificationType =
  | "resonate"           // Someone resonated with your post
  | "amplify"            // Someone amplified your post
  | "anchor"             // Someone anchored your post
  | "attunement_new"     // New attunement (open mode)
  | "attunement_request" // Someone requested to attune (approval mode)
  | "attunement_approved" // Your request was approved
  | "band_crossed"       // Your Coherence Score entered a new band
  | "integrity_milestone" // Score milestone reached
  | "platform_milestone"; // Platform milestone (first post, etc.)

const HIGH_SIGNAL_TYPES: NotificationType[] = [
  "band_crossed",
  "integrity_milestone",
  "platform_milestone",
  "attunement_approved",
];

const NOTIFICATION_BODIES: Record<NotificationType, (actorHandle?: string, extra?: string) => string> = {
  resonate: (h) => `${h ?? "Someone"} resonated with your post`,
  amplify: (h) => `${h ?? "Someone"} amplified your post`,
  anchor: (h) => `${h ?? "Someone"} anchored your post`,
  attunement_new: (h) => `${h ?? "Someone"} attuned to you`,
  attunement_request: (h) => `${h ?? "Someone"} requested to attune to you`,
  attunement_approved: (h) => `${h ?? "A creator"} approved your attunement request`,
  band_crossed: (_, extra) => extra ?? "Your Coherence Score entered a new band",
  integrity_milestone: (_, extra) => extra ?? "Integrity milestone reached",
  platform_milestone: (_, extra) => extra ?? "Platform milestone reached",
};

/**
 * Creates a notification. Handles batching for high-volume events.
 */
export async function createNotification(params: {
  userId: string;             // Recipient
  type: NotificationType;
  actorId?: string | null;
  actorHandle?: string;
  referenceId?: string;
  referenceType?: string;
  body?: string;              // Override default body
  customBody?: string;        // Passed to body template as 'extra'
}): Promise<void> {
  const {
    userId,
    type,
    actorId,
    actorHandle,
    referenceId,
    referenceType,
    customBody,
  } = params;

  const priority = HIGH_SIGNAL_TYPES.includes(type) ? "high" : "standard";
  const body = params.body ?? NOTIFICATION_BODIES[type](actorHandle, customBody);

  // For volume events (resonate/amplify/anchor), check if a recent unread notification
  // exists for the same post from a different actor. If so, batch.
  const isBatchable = ["resonate", "amplify", "anchor", "attunement_new"].includes(type);

  if (isBatchable && referenceId) {
    const [existing] = await db
      .select({ id: notifications.id, batchCount: notifications.batchCount })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.type, type),
          eq(notifications.referenceId, referenceId),
          eq(notifications.isRead, false),
          eq(notifications.isBatched, true)
        )
      )
      .limit(1);

    if (existing) {
      // Increment batch count
      await db
        .update(notifications)
        .set({
          batchCount: existing.batchCount + 1,
          body: `${existing.batchCount + 1} ${type === "resonate" ? "resonances" : type === "amplify" ? "amplifies" : type === "anchor" ? "anchors" : "attunements"} on your post`,
        })
        .where(eq(notifications.id, existing.id));
      return;
    }
  }

  // Insert new notification
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await db.insert(notifications).values({
    userId,
    type,
    priority,
    actorId: actorId ?? null,
    referenceId: referenceId ?? null,
    referenceType: referenceType ?? null,
    body,
    isBatched: isBatchable,
    expiresAt,
  });
}

/**
 * Returns count of unread notifications for a user.
 */
export async function getUnreadCount(userId: string): Promise<number> {
  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  return result?.count ?? 0;
}
```

---

## Wire Notifications into Platform Events

After creating the library, wire it into existing actions. Add these calls — do not modify the core logic of each action, just append the notification call.

### In `src/app/api/interactions/route.ts` (Phase 7)

After successfully inserting a new interaction:

```typescript
import { createNotification } from "@/lib/notifications";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// After db.insert(interactions)... and incrementing count:
// Fetch actor handle for notification body
const [actor] = await db
  .select({ username: users.username })
  .from(users)
  .where(eq(users.id, user.id))
  .limit(1);

await createNotification({
  userId: post.authorId,
  type: type === "RESONATE" ? "resonate" : type === "AMPLIFY" ? "amplify" : "anchor",
  actorId: user.id,
  actorHandle: actor?.username,
  referenceId: postId,
  referenceType: "post",
}).catch(() => {});
```

### In `src/app/api/attunements/route.ts` (Phase 7)

After successful open-mode attunement:

```typescript
import { createNotification } from "@/lib/notifications";

// After inserting attunement:
const [actor] = await db.select({ username: users.username }).from(users).where(eq(users.id, user.id)).limit(1);

await createNotification({
  userId: creatorId,
  type: "attunement_new",
  actorId: user.id,
  actorHandle: actor?.username,
}).catch(() => {});
```

After sending approval-mode request:

```typescript
await createNotification({
  userId: creatorId,
  type: "attunement_request",
  actorId: user.id,
  actorHandle: actor?.username,
  referenceId: requestId, // the inserted request id
  referenceType: "attunement_request",
}).catch(() => {});
```

### In `src/app/api/attunements/requests/route.ts` (Phase 7)

After approving a request:

```typescript
await createNotification({
  userId: request.requesterId,
  type: "attunement_approved",
  actorId: user.id,
}).catch(() => {});
```

### In `src/lib/coherence.ts` — `stampBandCrossed()` hook

After firing the Soul Ledger stamp in `applyCoherenceEvent()`:

```typescript
import { createNotification } from "@/lib/notifications";

// After calling stampBandCrossed():
await createNotification({
  userId,
  type: "band_crossed",
  customBody: `Your Coherence Score entered ${bandLabels[newBand] ?? newBand}`,
}).catch(() => {});
```

### In `src/lib/coherence.ts` — `stampIntegrityMilestone()` hook

After calling `stampIntegrityMilestone()`:

```typescript
await createNotification({
  userId,
  type: "integrity_milestone",
  customBody: `Coherence Score reached ${milestone}`,
}).catch(() => {});
```

---

## Notifications API Routes

### `src/app/api/notifications/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { and, desc, eq, gt, lt } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "30"), 100);
  const offset = parseInt(url.searchParams.get("offset") ?? "0");

  const items = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(
      // High-signal first, then by date
      desc(notifications.priority),
      desc(notifications.createdAt)
    )
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ notifications: items });
}
```

### `src/app/api/notifications/read/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

// Mark one or all notifications as read
export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, all } = await req.json() as { id?: string; all?: boolean };

  if (all) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, user.id));
  } else if (id) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, user.id)));
  }

  return NextResponse.json({ ok: true });
}
```

### `src/app/api/notifications/count/route.ts`

```typescript
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/notifications";

export async function GET() {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ count: 0 });
  }
  const count = await getUnreadCount(user.id);
  return NextResponse.json({ count });
}
```

---

## Notifications Page

### `src/app/(signal)/notifications/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { NotificationsList } from "@/components/notifications/NotificationsList";

export default async function NotificationsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const items = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.priority), desc(notifications.createdAt))
    .limit(60);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          Notifications
        </h1>
      </div>
      <NotificationsList initialItems={items} userId={user.id} />
    </div>
  );
}
```

---

### `src/components/notifications/NotificationsList.tsx`

```tsx
"use client";

import { useState, useEffect } from "react";
import { formatRelativeTime } from "@/lib/relative-time";

type NotificationItem = {
  id: string;
  type: string;
  priority: string;
  body: string;
  isRead: boolean;
  isBatched: boolean;
  batchCount: number;
  createdAt: Date;
  referenceId: string | null;
  referenceType: string | null;
};

type Props = {
  initialItems: NotificationItem[];
  userId: string;
};

const TYPE_ICONS: Record<string, string> = {
  resonate: "◇",
  amplify: "↑",
  anchor: "△",
  attunement_new: "○",
  attunement_request: "○",
  attunement_approved: "●",
  band_crossed: "◆",
  integrity_milestone: "◆",
  platform_milestone: "★",
};

export function NotificationsList({ initialItems, userId }: Props) {
  const [items, setItems] = useState(initialItems);
  const [markingAll, setMarkingAll] = useState(false);

  // Mark all as read on mount
  useEffect(() => {
    const unread = initialItems.filter((n) => !n.isRead);
    if (unread.length > 0) {
      fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      }).then(() => {
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      });
    }
  }, []);

  const highSignal = items.filter((n) => n.priority === "high");
  const standard = items.filter((n) => n.priority !== "high");

  if (items.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-tertiary)]">
        No notifications yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {highSignal.length > 0 && (
        <section>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Milestones
          </p>
          <div className="space-y-1">
            {highSignal.map((n) => (
              <NotifRow key={n.id} item={n} />
            ))}
          </div>
        </section>
      )}
      {standard.length > 0 && (
        <section>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Activity
          </p>
          <div className="space-y-1">
            {standard.map((n) => (
              <NotifRow key={n.id} item={n} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function NotifRow({ item }: { item: NotificationItem }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-[var(--radius-md)] px-4 py-3 ${
        !item.isRead
          ? "bg-[var(--color-surface-raised)] border border-[var(--color-border-default)]"
          : "border border-transparent"
      }`}
    >
      <span className="mt-0.5 shrink-0 font-mono text-sm text-[var(--color-text-tertiary)]">
        {TYPE_ICONS[item.type] ?? "·"}
      </span>
      <div className="min-w-0">
        <p className={`text-sm ${!item.isRead ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>
          {item.body}
        </p>
        <p className="mt-0.5 font-mono text-xs text-[var(--color-text-tertiary)]">
          {formatRelativeTime(item.createdAt.toISOString())}
        </p>
      </div>
    </div>
  );
}
```

---

## Bell Icon Component

### `src/components/notifications/NotificationBell.tsx`

```tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = {
  initialCount?: number;
};

export function NotificationBell({ initialCount = 0 }: Props) {
  const [count, setCount] = useState(initialCount);

  // Poll for new notifications every 60 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/notifications/count");
        if (res.ok) {
          const data = await res.json();
          setCount(data.count ?? 0);
        }
      } catch {}
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? `${count} unread notifications` : "Notifications"}
      className="relative inline-flex items-center justify-center text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)] transition-colors"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-accent)] text-[10px] font-bold text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
```

---

## Add Bell to Headers

### `src/components/layout/StudioHeader.tsx` and `src/components/layout/SignalHeader.tsx`

In each header, import `NotificationBell` and add it to the nav area. The headers are server components — fetch the unread count server-side and pass as `initialCount`:

```tsx
// In the server component header:
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { getUnreadCount } from "@/lib/notifications";

// If user is authenticated:
const unreadCount = user ? await getUnreadCount(user.id) : 0;

// In JSX:
<NotificationBell initialCount={unreadCount} />
```

---

## Email Preference Stub in Settings

### `src/app/(studio)/settings/notifications/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notificationPreferences } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NotificationPreferencesForm } from "@/components/settings/NotificationPreferencesForm";

export default async function NotificationSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  let [prefs] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, user.id))
    .limit(1);

  // Auto-create prefs row if missing
  if (!prefs) {
    await db.insert(notificationPreferences).values({ userId: user.id });
    [prefs] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, user.id))
      .limit(1);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Notification settings
      </h1>
      <NotificationPreferencesForm prefs={prefs!} />
    </div>
  );
}
```

### `src/components/settings/NotificationPreferencesForm.tsx`

```tsx
"use client";

import { useTransition, useState } from "react";
import { updateNotificationPreferences } from "@/app/(studio)/settings/notifications/actions";

type Props = {
  prefs: {
    emailEnabled: boolean;
    emailFrequency: string | null;
    pushEnabled: boolean;
  };
};

export function NotificationPreferencesForm({ prefs }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateNotificationPreferences(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6">
      <div>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="emailEnabled"
            defaultChecked={prefs.emailEnabled}
            className="rounded"
          />
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              Email notifications
            </p>
            <p className="text-xs text-[var(--color-text-tertiary)]">
              Off by default. Enable to receive summary emails.
            </p>
          </div>
        </label>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]">
          Email frequency
        </label>
        <select
          name="emailFrequency"
          defaultValue={prefs.emailFrequency ?? "weekly"}
          className="w-full max-w-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        >
          <option value="instant">Instant</option>
          <option value="daily">Daily digest</option>
          <option value="weekly">Weekly digest</option>
        </select>
      </div>

      <div>
        <label className="flex items-center gap-3 cursor-pointer opacity-50 cursor-not-allowed">
          <input type="checkbox" disabled defaultChecked={false} className="rounded" />
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              Push notifications
            </p>
            <p className="text-xs text-[var(--color-text-tertiary)]">
              Coming soon.
            </p>
          </div>
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
        {saved && (
          <span className="text-sm text-emerald-600 dark:text-emerald-400">Saved</span>
        )}
      </div>
    </form>
  );
}
```

### `src/app/(studio)/settings/notifications/actions.ts`

```typescript
"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notificationPreferences } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateNotificationPreferences(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const emailEnabled = formData.get("emailEnabled") === "on";
  const emailFrequency = String(formData.get("emailFrequency") ?? "weekly") as
    | "instant"
    | "daily"
    | "weekly";

  await db
    .update(notificationPreferences)
    .set({ emailEnabled, emailFrequency, updatedAt: new Date() })
    .where(eq(notificationPreferences.userId, user.id));

  revalidatePath("/settings/notifications");
}
```

---

## Notification Cleanup Cron (API Route)

### `src/app/api/cron/notifications-cleanup/route.ts`

This route deletes expired notifications (older than 30 days). Wire it to a cron job post-launch. For now it's callable manually.

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { lt } from "drizzle-orm";

export async function POST(req: NextRequest) {
  // Simple auth: require secret header in production
  const secret = req.headers.get("x-cron-secret");
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);

  await db.delete(notifications).where(lt(notifications.createdAt, cutoff));

  return NextResponse.json({ ok: true });
}
```

---

## Add Notification Settings to StudioNav

In `src/components/layout/StudioNav.tsx`, add a link to `/settings/notifications`.

---

## File Checklist

**New files:**
- [ ] `src/lib/notifications.ts`
- [ ] `src/app/api/notifications/route.ts`
- [ ] `src/app/api/notifications/read/route.ts`
- [ ] `src/app/api/notifications/count/route.ts`
- [ ] `src/app/api/cron/notifications-cleanup/route.ts`
- [ ] `src/app/(signal)/notifications/page.tsx`
- [ ] `src/app/(studio)/settings/notifications/page.tsx`
- [ ] `src/app/(studio)/settings/notifications/actions.ts`
- [ ] `src/components/notifications/NotificationsList.tsx`
- [ ] `src/components/notifications/NotificationBell.tsx`
- [ ] `src/components/settings/NotificationPreferencesForm.tsx`

**Updated files:**
- [ ] `src/app/api/interactions/route.ts` — add createNotification calls
- [ ] `src/app/api/attunements/route.ts` — add createNotification calls
- [ ] `src/app/api/attunements/requests/route.ts` — add createNotification on approval
- [ ] `src/lib/coherence.ts` — add createNotification in band_crossed and milestone flows
- [ ] `src/components/layout/StudioHeader.tsx` — add NotificationBell
- [ ] `src/components/layout/SignalHeader.tsx` — add NotificationBell
- [ ] `src/components/layout/StudioNav.tsx` — add notification settings link

---

## Verification

1. Resonate on a post → bell count increments for post author
2. Visit `/notifications` as post author → resonate notification listed
3. Notifications marked read on page view → bell count clears
4. Multiple resonates on same post (same viewer) → batch count increases
5. Band crossing → high-signal notification created and appears under "Milestones"
6. `/settings/notifications` → email toggle saves + persists
7. `/api/notifications/count` returns correct count for authenticated user
8. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No email sending — infrastructure only (no SMTP, no email templates)
- No push notifications
- No notification grouping UI beyond priority sections
- No notification settings for individual notification types (type overrides come post-launch)
- No real-time WebSocket notifications — polling only (60s interval on bell)
- No feed inline notification cards — polish pass post-launch
