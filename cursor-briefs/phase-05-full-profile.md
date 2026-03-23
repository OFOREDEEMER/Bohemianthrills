# Cursor Brief — Phase 5: Full Profile
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 4 complete (Studio Landing live)

---

## What This Brief Covers

Upgrade the creator profile at `/(signal)/[handle]/page.tsx` from the minimal stub into the full public-facing creator page, plus the private `/(studio)/settings/profile/page.tsx` edit form.

**Profile sections (public view):**
1. Banner — full-width, tall
2. Avatar + display name + handle + bio
3. Attune button + attunement count (if public)
4. Social links — behind expandable "Links" section, collapsed by default
5. Coherence Score band — visible only if creator has `scoreVisible: true`
6. Content tabs — Posts | Soul Ledger
7. Posts grid — all public posts, chronological
8. Soul Ledger section — stamps per creator's `ledgerVisible` setting
9. "Edit profile" link (owner only) → `/settings/profile`

**Profile settings (owner only):**
- Edit display name, bio, avatar, banner
- Social links management (add/edit/remove)
- Attunement mode (open / approval-required / closed)
- Score visibility toggle
- Soul Ledger visibility selector
- Handle change — 30-day cooldown enforced, Soul Ledger stamp on change

Do not build beyond what is in this brief.

---

## Design Principles (Locked)

- **Banner:** Full-width, tall (aspect-ratio: 3/1 on desktop, 2.5/1 on mobile)
- **Social links:** Collapsed by default. Expandable via a "Links" button — not a separate section header.
- **Score display:** Band only publicly. `◆ [Band]` format. Owner can see exact score in Studio (Phase 6). Score hidden entirely if `scoreVisible: false`.
- **Soul Ledger framing:** "Integrity record" — framed as alignment, not judgment.
- **Handle changes:** 30-day cooldown. Enforced server-side. Shown as "cooldown until [date]" in settings if blocked.
- **Follower/following lists:** Private to creator only — never shown on public profile.
- **Block:** Already exists in schema — do not surface on profile page (that's a contextual action, not a profile element).

---

## Updated Profile Query

### `src/lib/profile-queries.ts`

This file already exists. Extend `getUserByUsername` to return all new fields:

```typescript
// Extend the existing getUserByUsername return to include:
// avatarUrl, bannerUrl, socialLinks, attunementMode, scoreVisible,
// ledgerVisible, followerCount, followingCount, postCount, createdAt, creatorType
```

Add a new function:

```typescript
import { db } from "@/lib/db";
import { users, soulLedger } from "@/lib/db/schema";
import { eq, desc, and } from "drizzle-orm";
import { getCoherenceScore } from "@/lib/coherence";

export async function getProfileData(handle: string, viewerId: string | null) {
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
      socialLinks: users.socialLinks,
      attunementMode: users.attunementMode,
      scoreVisible: users.scoreVisible,
      ledgerVisible: users.ledgerVisible,
      followerCount: users.followerCount,
      postCount: users.postCount,
      createdAt: users.createdAt,
      creatorType: users.creatorType,
    })
    .from(users)
    .where(eq(users.username, handle.toLowerCase()))
    .limit(1);

  if (!user) return null;

  const isOwner = viewerId === user.id;

  // Score: only if visible (or owner)
  let scoreBand: string | null = null;
  let scoreValue: string | null = null;
  if (user.scoreVisible || isOwner) {
    const score = await getCoherenceScore(user.id);
    if (score) {
      scoreBand = score.band;
      if (isOwner) scoreValue = score.score as string;
    }
  }

  // Soul Ledger: respect visibility setting
  let ledgerEntries: Array<{
    id: string;
    stampType: string;
    label: string;
    description: string;
    isMilestone: boolean;
    milestoneLabel: string | null;
    createdAt: Date;
  }> = [];

  const canSeeLedger =
    isOwner ||
    user.ledgerVisible === "public" ||
    (user.ledgerVisible === "attunement_only" && viewerId !== null);
  // Note: attunement_only check is approximate here — Phase 7 adds proper attunement gate

  if (canSeeLedger) {
    ledgerEntries = await db
      .select({
        id: soulLedger.id,
        stampType: soulLedger.stampType,
        label: soulLedger.label,
        description: soulLedger.description,
        isMilestone: soulLedger.isMilestone,
        milestoneLabel: soulLedger.milestoneLabel,
        createdAt: soulLedger.createdAt,
      })
      .from(soulLedger)
      .where(eq(soulLedger.userId, user.id))
      .orderBy(desc(soulLedger.createdAt))
      .limit(30);
  }

  return {
    user,
    isOwner,
    scoreBand,
    scoreValue,
    ledgerEntries,
    canSeeLedger,
  };
}
```

---

## Full Profile Page

### `src/app/(signal)/[handle]/page.tsx`

Replace entirely:

```tsx
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { isAttuned } from "@/lib/feed-queries";
import { getProfileData } from "@/lib/profile-queries";
import { getPublicPostsForAuthor } from "@/lib/profile-queries";
import { ProfileBanner } from "@/components/profile/ProfileBanner";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileTabs } from "@/components/profile/ProfileTabs";

interface Props {
  params: { handle: string };
}

export default async function ProfilePage({ params }: Props) {
  const { user: viewer, session } = await getSession();
  const viewerId = viewer && session ? viewer.id : null;

  const data = await getProfileData(params.handle, viewerId);
  if (!data) notFound();

  const { user, isOwner, scoreBand, scoreValue, ledgerEntries, canSeeLedger } = data;

  const attuned =
    viewerId && !isOwner ? await isAttuned(viewerId, user.id) : false;

  const publicPosts = await getPublicPostsForAuthor(user.id);

  return (
    <div>
      {/* Banner */}
      <ProfileBanner bannerUrl={user.bannerUrl} />

      {/* Header: avatar, name, handle, bio, links, score, attune */}
      <div className="mx-auto max-w-3xl px-4">
        <ProfileHeader
          user={user}
          isOwner={isOwner}
          scoreBand={scoreBand}
          attuned={attuned}
          viewerId={viewerId}
        />

        {/* Content tabs: Posts | Soul Ledger */}
        <ProfileTabs
          userId={user.id}
          posts={publicPosts}
          ledgerEntries={ledgerEntries}
          canSeeLedger={canSeeLedger}
          isOwner={isOwner}
        />
      </div>
    </div>
  );
}
```

---

## Profile Components

All new components live in `src/components/profile/`. Some already exist (`AttuneButton`). Do not overwrite existing working components — add alongside.

---

### `src/components/profile/ProfileBanner.tsx`

```tsx
type Props = { bannerUrl: string | null };

export function ProfileBanner({ bannerUrl }: Props) {
  return (
    <div
      className="w-full bg-[var(--color-surface-raised)]"
      style={{ aspectRatio: "3 / 1", maxHeight: "280px" }}
    >
      {bannerUrl ? (
        <img
          src={bannerUrl}
          alt="Profile banner"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-[var(--color-surface-raised)] to-[var(--color-surface-overlay)]" />
      )}
    </div>
  );
}
```

---

### `src/components/profile/ProfileHeader.tsx`

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { AttuneButton } from "./AttuneButton";
import { CoherenceBadge } from "@/components/studio/CoherenceBadge";

type SocialLink = {
  platform: string;
  url: string;
  displayLabel?: string;
};

type Props = {
  user: {
    id: string;
    username: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    socialLinks: SocialLink[] | null;
    followerCount: number;
    postCount: number;
    creatorType: string | null;
  };
  isOwner: boolean;
  scoreBand: string | null;
  attuned: boolean;
  viewerId: string | null;
};

export function ProfileHeader({ user, isOwner, scoreBand, attuned, viewerId }: Props) {
  const [linksOpen, setLinksOpen] = useState(false);
  const links = user.socialLinks ?? [];

  return (
    <div className="-mt-10 pb-6 border-b border-[var(--color-border-subtle)]">
      {/* Avatar */}
      <div className="flex items-end justify-between">
        <div className="h-20 w-20 rounded-full border-4 border-[var(--color-surface-base)] bg-[var(--color-surface-raised)] overflow-hidden">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.displayName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-2xl font-display text-[var(--color-text-tertiary)]">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 mb-1">
          {isOwner && (
            <Link
              href="/settings/profile"
              className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-raised)] transition-colors"
            >
              Edit profile
            </Link>
          )}
          <AttuneButton
            creatorId={user.id}
            creatorHandle={user.username}
            viewerId={viewerId}
            initialAttuned={attuned}
          />
        </div>
      </div>

      {/* Name + handle */}
      <div className="mt-3">
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          {user.displayName}
        </h1>
        <p className="font-mono text-sm text-[var(--color-text-tertiary)]">
          @{user.username}
        </p>
      </div>

      {/* Bio */}
      {user.bio && (
        <p className="mt-3 text-[var(--color-text-secondary)] leading-relaxed">
          {user.bio}
        </p>
      )}

      {/* Stats row */}
      <div className="mt-3 flex items-center gap-4 text-sm text-[var(--color-text-tertiary)]">
        <span>{user.postCount.toLocaleString()} posts</span>
        <span>{user.followerCount.toLocaleString()} attuned</span>
      </div>

      {/* Score band */}
      {scoreBand && scoreBand !== "unscored" && (
        <div className="mt-3">
          <CoherenceBadge band={scoreBand} size="sm" />
        </div>
      )}

      {/* Social links (expandable) */}
      {links.length > 0 && (
        <div className="mt-3">
          <button
            onClick={() => setLinksOpen((o) => !o)}
            className="text-sm text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] transition-colors"
          >
            {linksOpen ? "Hide links ↑" : `Links (${links.length}) ↓`}
          </button>
          {linksOpen && (
            <div className="mt-2 flex flex-wrap gap-2">
              {links.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[var(--color-border-default)] px-3 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-raised)] transition-colors"
                >
                  {link.displayLabel ?? link.platform}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

---

### `src/components/profile/ProfileTabs.tsx`

```tsx
"use client";

import { useState } from "react";
import { sanitizePostHtml } from "@/lib/sanitize-html";
import { formatRelativeTime } from "@/lib/relative-time";
import { SoulLedgerTimeline } from "./SoulLedgerTimeline";

type Post = {
  id: string;
  content: string;
  publishedAt: Date;
  resonanceCount: number;
};

type LedgerEntry = {
  id: string;
  stampType: string;
  label: string;
  description: string;
  isMilestone: boolean;
  milestoneLabel: string | null;
  createdAt: Date;
};

type Props = {
  userId: string;
  posts: Post[];
  ledgerEntries: LedgerEntry[];
  canSeeLedger: boolean;
  isOwner: boolean;
};

type Tab = "posts" | "ledger";

export function ProfileTabs({ posts, ledgerEntries, canSeeLedger, isOwner }: Props) {
  const [tab, setTab] = useState<Tab>("posts");

  return (
    <div className="mt-6">
      {/* Tab bar */}
      <div className="flex gap-6 border-b border-[var(--color-border-subtle)]">
        <TabButton active={tab === "posts"} onClick={() => setTab("posts")}>
          Posts
        </TabButton>
        {canSeeLedger && (
          <TabButton active={tab === "ledger"} onClick={() => setTab("ledger")}>
            Integrity record
          </TabButton>
        )}
      </div>

      {/* Tab content */}
      <div className="mt-6">
        {tab === "posts" && (
          <div className="space-y-6">
            {posts.length === 0 && (
              <p className="text-sm text-[var(--color-text-tertiary)]">
                No public posts yet.
              </p>
            )}
            {posts.map((post) => (
              <article
                key={post.id}
                className="border-b border-[var(--color-border-subtle)] pb-6"
              >
                <div
                  className="text-[var(--color-text-primary)] prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }}
                />
                <div className="mt-2 flex items-center gap-4">
                  <p className="font-mono text-xs text-[var(--color-text-tertiary)]">
                    {formatRelativeTime(post.publishedAt.toISOString())}
                  </p>
                  {post.resonanceCount > 0 && (
                    <p className="font-mono text-xs text-[var(--color-text-tertiary)]">
                      {post.resonanceCount} resonances
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === "ledger" && canSeeLedger && (
          <SoulLedgerTimeline entries={ledgerEntries} isOwner={isOwner} />
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`pb-3 text-sm font-medium transition-colors border-b-2 ${
        active
          ? "border-[var(--color-text-primary)] text-[var(--color-text-primary)]"
          : "border-transparent text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
      }`}
    >
      {children}
    </button>
  );
}
```

---

### `src/components/profile/SoulLedgerTimeline.tsx`

```tsx
import { formatRelativeTime } from "@/lib/relative-time";

type LedgerEntry = {
  id: string;
  stampType: string;
  label: string;
  description: string;
  isMilestone: boolean;
  milestoneLabel: string | null;
  createdAt: Date;
};

type Props = {
  entries: LedgerEntry[];
  isOwner: boolean;
};

const STAMP_ICONS: Record<string, string> = {
  account_created: "◇",
  content_published: "·",
  band_crossed: "◆",
  integrity_milestone: "◆",
  authorship_verified: "○",
  repair_acknowledged: "△",
  platform_milestone: "★",
};

export function SoulLedgerTimeline({ entries, isOwner }: Props) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-tertiary)]">
        {isOwner
          ? "Your integrity record begins with your first published post."
          : "No public integrity record entries yet."}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <p className="mb-4 text-xs text-[var(--color-text-tertiary)]">
        An immutable record of creative presence and platform conduct.
      </p>
      {entries.map((entry) => (
        <div
          key={entry.id}
          className={`flex gap-3 py-3 ${
            entry.isMilestone
              ? "border-l-2 border-[var(--color-accent)] pl-3"
              : "pl-4"
          }`}
        >
          <span className="mt-0.5 shrink-0 font-mono text-sm text-[var(--color-text-tertiary)]">
            {STAMP_ICONS[entry.stampType] ?? "·"}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              {entry.label}
            </p>
            {entry.isMilestone && (
              <p className="text-xs text-[var(--color-text-secondary)]">
                {entry.description}
              </p>
            )}
            <p className="mt-0.5 font-mono text-xs text-[var(--color-text-tertiary)]">
              {formatRelativeTime(entry.createdAt.toISOString())}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
```

---

## Profile Settings Page

### `src/app/(studio)/settings/profile/page.tsx`

Replace the existing stub. This is a server component wrapping a client form.

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ProfileSettingsForm } from "@/components/settings/ProfileSettingsForm";

export default async function ProfileSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [profile] = await db
    .select({
      username: users.username,
      displayName: users.displayName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
      socialLinks: users.socialLinks,
      attunementMode: users.attunementMode,
      scoreVisible: users.scoreVisible,
      ledgerVisible: users.ledgerVisible,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!profile) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Profile settings
      </h1>
      <ProfileSettingsForm profile={profile} userId={user.id} />
    </div>
  );
}
```

---

### `src/components/settings/ProfileSettingsForm.tsx`

This is a client form component. Keep it simple — no fancy multi-step, just one scrollable form.

```tsx
"use client";

import { useState, useTransition } from "react";
import { updateProfile } from "@/app/(studio)/settings/actions";

type SocialLink = { platform: string; url: string; displayLabel?: string };

type Props = {
  userId: string;
  profile: {
    username: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    bannerUrl: string | null;
    socialLinks: SocialLink[] | null;
    attunementMode: string;
    scoreVisible: boolean;
    ledgerVisible: string;
    updatedAt: Date;
  };
};

const ATTUNEMENT_LABELS: Record<string, string> = {
  open: "Open — anyone can attune",
  approval: "Approval required",
  closed: "Closed — no new attunements",
};

const LEDGER_LABELS: Record<string, string> = {
  public: "Public — anyone can view",
  attunement_only: "Attuned only",
  private: "Private — only you",
};

export function ProfileSettingsForm({ userId, profile }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateProfile(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-8">

      {/* Display name */}
      <Field label="Display name">
        <input
          name="displayName"
          defaultValue={profile.displayName}
          maxLength={80}
          required
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      {/* Bio */}
      <Field label="Bio">
        <textarea
          name="bio"
          defaultValue={profile.bio ?? ""}
          maxLength={300}
          rows={3}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)] resize-none"
        />
      </Field>

      {/* Avatar URL */}
      <Field label="Avatar URL" hint="Direct image URL (MinIO upload coming)">
        <input
          name="avatarUrl"
          type="url"
          defaultValue={profile.avatarUrl ?? ""}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      {/* Banner URL */}
      <Field label="Banner URL" hint="Direct image URL (MinIO upload coming)">
        <input
          name="bannerUrl"
          type="url"
          defaultValue={profile.bannerUrl ?? ""}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      {/* Attunement mode */}
      <Field label="Who can attune to you">
        <select
          name="attunementMode"
          defaultValue={profile.attunementMode}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        >
          <option value="open">{ATTUNEMENT_LABELS.open}</option>
          <option value="approval">{ATTUNEMENT_LABELS.approval}</option>
          <option value="closed">{ATTUNEMENT_LABELS.closed}</option>
        </select>
      </Field>

      {/* Score visibility */}
      <Field label="Coherence Score visibility">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            name="scoreVisible"
            defaultChecked={profile.scoreVisible}
            className="rounded"
          />
          <span className="text-sm text-[var(--color-text-secondary)]">
            Show score band on my public profile
          </span>
        </label>
      </Field>

      {/* Soul Ledger visibility */}
      <Field label="Integrity record visibility">
        <select
          name="ledgerVisible"
          defaultValue={profile.ledgerVisible}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        >
          <option value="public">{LEDGER_LABELS.public}</option>
          <option value="attunement_only">{LEDGER_LABELS.attunement_only}</option>
          <option value="private">{LEDGER_LABELS.private}</option>
        </select>
      </Field>

      {/* Submit */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
        >
          {isPending ? "Saving…" : "Save changes"}
        </button>
        {saved && (
          <span className="text-sm text-emerald-600 dark:text-emerald-400">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]">
        {label}
      </label>
      {hint && (
        <p className="mb-1.5 text-xs text-[var(--color-text-tertiary)]">{hint}</p>
      )}
      {children}
    </div>
  );
}
```

---

## Settings Action — updateProfile

### `src/app/(studio)/settings/actions.ts`

This file already exists. Add the `updateProfile` action (keep any existing actions):

```typescript
"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, soulLedger } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const profileSchema = z.object({
  displayName: z.string().min(1).max(80),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().url().optional().or(z.literal("")),
  bannerUrl: z.string().url().optional().or(z.literal("")),
  attunementMode: z.enum(["open", "approval", "closed"]),
  scoreVisible: z.boolean(),
  ledgerVisible: z.enum(["public", "attunement_only", "private"]),
});

export async function updateProfile(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const parsed = profileSchema.safeParse({
    displayName: String(formData.get("displayName") ?? ""),
    bio: String(formData.get("bio") ?? "") || undefined,
    avatarUrl: String(formData.get("avatarUrl") ?? "") || undefined,
    bannerUrl: String(formData.get("bannerUrl") ?? "") || undefined,
    attunementMode: String(formData.get("attunementMode") ?? "open"),
    scoreVisible: formData.get("scoreVisible") === "on",
    ledgerVisible: String(formData.get("ledgerVisible") ?? "public"),
  });

  if (!parsed.success) return; // Client validation catches this first

  await db
    .update(users)
    .set({
      displayName: parsed.data.displayName,
      bio: parsed.data.bio ?? null,
      avatarUrl: parsed.data.avatarUrl || null,
      bannerUrl: parsed.data.bannerUrl || null,
      attunementMode: parsed.data.attunementMode,
      scoreVisible: parsed.data.scoreVisible,
      ledgerVisible: parsed.data.ledgerVisible,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath(`/${user.username}`);
  revalidatePath("/settings/profile");
}
```

---

## File Checklist

**New files:**
- [ ] `src/components/profile/ProfileBanner.tsx`
- [ ] `src/components/profile/ProfileHeader.tsx`
- [ ] `src/components/profile/ProfileTabs.tsx`
- [ ] `src/components/profile/SoulLedgerTimeline.tsx`
- [ ] `src/components/settings/ProfileSettingsForm.tsx`

**Updated files:**
- [ ] `src/lib/profile-queries.ts` — add `getProfileData()` function
- [ ] `src/app/(signal)/[handle]/page.tsx` — full profile page
- [ ] `src/app/(studio)/settings/profile/page.tsx` — replace stub
- [ ] `src/app/(studio)/settings/actions.ts` — add `updateProfile()`

---

## Verification

1. Visit `/@[handle]` for a signed-in user → profile renders with banner area, avatar, name, handle, bio
2. Score band shows if `scoreVisible: true` and score exists — uses `◆ [Band]` format
3. "Links" button shows/hides social links
4. "Integrity record" tab visible (uses public ledger visibility by default)
5. Sign in as owner → "Edit profile" link appears. Visit `/settings/profile` → form loads with current values.
6. Edit display name → submit → revalidates, profile reflects change
7. Toggle score visibility off → visit profile as non-owner → no score badge shown
8. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No handle change UI (requires cooldown enforcement — post-launch feature)
- No avatar/banner direct upload (MinIO file upload for profiles comes post Phase 2 MinIO work)
- No attunement request flow (approval mode) — Phase 7
- No DM initiation — post-launch
- No score breakdown on profile — lives in Studio only (Phase 6)
- No content type grid (visual portfolio mode) — Phase 10
- No block action on profile — Phase 7 (interactions)
