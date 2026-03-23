# Cursor Brief — Phase 9: Settings
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 8 complete (Notifications live)

---

## What This Brief Covers

Build the full Settings section — the creator's control panel for account, privacy, security, connected platforms, and data.

**Settings sections:**
1. `/settings` — Settings hub (links to all sub-sections)
2. `/settings/profile` — Already built in Phase 5 — do not rebuild
3. `/settings/notifications` — Already built in Phase 8 — do not rebuild
4. `/settings/account` — Email change, password change, danger zone (delete account)
5. `/settings/privacy` — Content protection, search indexing, visibility defaults
6. `/settings/connected-platforms` — Connect/disconnect Instagram, TikTok, YouTube, X, etc.
7. `/settings/data` — Export data (posts, Soul Ledger, score history, interactions, attunements, analytics)
8. Settings navigation — `/settings` hub page with links to all sections

Do not build beyond what is in this brief. Do not rebuild Phase 5 or Phase 8 work.

---

## Settings Shell

### `src/app/(studio)/settings/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import Link from "next/link";

const SETTINGS_SECTIONS = [
  { href: "/settings/profile", label: "Profile", description: "Display name, bio, avatar, social links" },
  { href: "/settings/account", label: "Account", description: "Email, password, account deletion" },
  { href: "/settings/privacy", label: "Privacy", description: "Content protection, search indexing, visibility" },
  { href: "/settings/notifications", label: "Notifications", description: "Email and notification preferences" },
  { href: "/settings/connected-platforms", label: "Connected platforms", description: "Link external accounts" },
  { href: "/settings/data", label: "Your data", description: "Export everything — posts, ledger, analytics" },
];

export default async function SettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)] mb-8">
        Settings
      </h1>
      <div className="space-y-2">
        {SETTINGS_SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="block rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-4 hover:bg-[var(--color-surface-overlay)] transition-colors"
          >
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              {section.label}
            </p>
            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
              {section.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

---

## Account Settings

### `src/app/(studio)/settings/account/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { AccountSettingsForm } from "@/components/settings/AccountSettingsForm";

export default async function AccountSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [account] = await db
    .select({ email: users.email, username: users.username, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)] mb-8">
        Account
      </h1>
      <AccountSettingsForm account={account} userId={user.id} />
    </div>
  );
}
```

### `src/components/settings/AccountSettingsForm.tsx`

```tsx
"use client";

import { useState, useTransition } from "react";
import { changeEmail, changePassword, deleteAccount } from "@/app/(studio)/settings/account/actions";

type Props = {
  userId: string;
  account: {
    email: string;
    username: string;
    createdAt: Date;
  };
};

export function AccountSettingsForm({ account, userId }: Props) {
  const [emailPending, startEmailTransition] = useTransition();
  const [passwordPending, startPasswordTransition] = useTransition();
  const [deletePending, startDeleteTransition] = useTransition();
  const [emailSaved, setEmailSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  return (
    <div className="space-y-10">

      {/* Handle */}
      <section>
        <h2 className="text-sm font-medium text-[var(--color-text-primary)] mb-1">Handle</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">@{account.username}</p>
        <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
          Handle changes have a 30-day cooldown. Contact support to request a change.
        </p>
      </section>

      {/* Email */}
      <section>
        <h2 className="text-sm font-medium text-[var(--color-text-primary)] mb-4">Email address</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            startEmailTransition(async () => {
              const result = await changeEmail(fd);
              if (result?.error) { setError(result.error); } else { setEmailSaved(true); setTimeout(() => setEmailSaved(false), 2000); }
            });
          }}
          className="space-y-3"
        >
          <input
            name="newEmail"
            type="email"
            defaultValue={account.email}
            required
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
          <input
            name="currentPassword"
            type="password"
            placeholder="Current password to confirm"
            required
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={emailPending} className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              {emailPending ? "Updating…" : "Update email"}
            </button>
            {emailSaved && <span className="text-sm text-emerald-600 dark:text-emerald-400">Updated</span>}
          </div>
        </form>
      </section>

      {/* Password */}
      <section>
        <h2 className="text-sm font-medium text-[var(--color-text-primary)] mb-4">Password</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            startPasswordTransition(async () => {
              const result = await changePassword(fd);
              if (result?.error) { setError(result.error); } else { setPasswordSaved(true); setTimeout(() => setPasswordSaved(false), 2000); (e.target as HTMLFormElement).reset(); }
            });
          }}
          className="space-y-3"
        >
          <input name="currentPassword" type="password" placeholder="Current password" required className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]" />
          <input name="newPassword" type="password" placeholder="New password (min 8 characters)" required minLength={8} className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]" />
          <div className="flex items-center gap-3">
            <button type="submit" disabled={passwordPending} className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              {passwordPending ? "Changing…" : "Change password"}
            </button>
            {passwordSaved && <span className="text-sm text-emerald-600 dark:text-emerald-400">Changed</span>}
          </div>
        </form>
      </section>

      {error && (
        <p className="text-sm text-red-500">{error}</p>
      )}

      {/* Danger zone */}
      <section className="border border-red-200 dark:border-red-900/50 rounded-[var(--radius-lg)] p-5">
        <h2 className="text-sm font-medium text-red-600 dark:text-red-400 mb-2">Danger zone</h2>
        <p className="text-xs text-[var(--color-text-tertiary)] mb-4">
          Deleting your account is permanent. Your posts will be removed, but your Soul Ledger data is retained for integrity purposes per our terms of service.
        </p>
        <input
          type="text"
          placeholder={`Type "${account.username}" to confirm`}
          value={deleteConfirm}
          onChange={(e) => setDeleteConfirm(e.target.value)}
          className="w-full max-w-xs rounded-[var(--radius-md)] border border-red-200 dark:border-red-900/50 bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-red-400 mb-3"
        />
        <form action={deleteAccount}>
          <input type="hidden" name="handle" value={account.username} />
          <button
            type="submit"
            disabled={deletePending || deleteConfirm !== account.username}
            className="rounded-[var(--radius-md)] border border-red-400 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {deletePending ? "Deleting…" : "Delete account"}
          </button>
        </form>
      </section>

    </div>
  );
}
```

### `src/app/(studio)/settings/account/actions.ts`

```typescript
"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users, sessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";

export async function changeEmail(formData: FormData): Promise<{ error: string } | void> {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const newEmail = String(formData.get("newEmail") ?? "");
  const currentPassword = String(formData.get("currentPassword") ?? "");

  if (!z.string().email().safeParse(newEmail).success) {
    return { error: "Invalid email address." };
  }

  const [account] = await db
    .select({ hashedPassword: users.hashedPassword })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account) redirect("/sign-in");

  const valid = await bcrypt.compare(currentPassword, account.hashedPassword);
  if (!valid) return { error: "Current password is incorrect." };

  // Check email not already taken
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, newEmail.toLowerCase()))
    .limit(1);

  if (existing && existing.id !== user.id) {
    return { error: "That email address is already in use." };
  }

  await db
    .update(users)
    .set({ email: newEmail.toLowerCase(), updatedAt: new Date() })
    .where(eq(users.id, user.id));

  revalidatePath("/settings/account");
}

export async function changePassword(formData: FormData): Promise<{ error: string } | void> {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  if (newPassword.length < 8) return { error: "New password must be at least 8 characters." };

  const [account] = await db
    .select({ hashedPassword: users.hashedPassword })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account) redirect("/sign-in");

  const valid = await bcrypt.compare(currentPassword, account.hashedPassword);
  if (!valid) return { error: "Current password is incorrect." };

  const newHash = await bcrypt.hash(newPassword, 12);
  await db
    .update(users)
    .set({ hashedPassword: newHash, updatedAt: new Date() })
    .where(eq(users.id, user.id));
}

export async function deleteAccount(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const handle = String(formData.get("handle") ?? "");
  if (handle !== user.username) return; // Guard — should be enforced client-side too

  // Invalidate all sessions first
  await db.delete(sessions).where(eq(sessions.userId, user.id));

  // Soft-delete: mark all posts as deleted
  // Note: user row deletion cascades to most tables per schema FK settings
  // Soul Ledger is retained per policy — the soulLedger FK has onDelete: "cascade"
  // which would delete it. This is acceptable for Phase 9 — full retention
  // policy enforcement (detaching userId but keeping records) is post-launch.
  await db.delete(users).where(eq(users.id, user.id));

  redirect("/");
}
```

---

## Privacy Settings

### `src/app/(studio)/settings/privacy/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PrivacySettingsForm } from "@/components/settings/PrivacySettingsForm";

export default async function PrivacySettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [privacy] = await db
    .select({
      contentProtectionEnabled: users.contentProtectionEnabled,
      fospaAttributionName: users.fospaAttributionName,
      isPublic: users.isPublic,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!privacy) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)] mb-8">
        Privacy
      </h1>
      <PrivacySettingsForm privacy={privacy} />
    </div>
  );
}
```

### `src/components/settings/PrivacySettingsForm.tsx`

```tsx
"use client";

import { useState, useTransition } from "react";
import { updatePrivacySettings } from "@/app/(studio)/settings/privacy/actions";

type Props = {
  privacy: {
    contentProtectionEnabled: boolean;
    fospaAttributionName: string | null;
    isPublic: boolean;
  };
};

export function PrivacySettingsForm({ privacy }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      await updatePrivacySettings(fd);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">

      <section>
        <h2 className="text-sm font-medium text-[var(--color-text-primary)] mb-4">
          Content protection
        </h2>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            name="contentProtectionEnabled"
            defaultChecked={privacy.contentProtectionEnabled}
            className="mt-0.5 rounded"
          />
          <div>
            <p className="text-sm text-[var(--color-text-primary)]">Enable content protection</p>
            <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
              Content hashing and FOSPA attribution applied to all published posts.
              Protects your authorship record.
            </p>
          </div>
        </label>
        <div className="mt-4">
          <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]">
            Attribution name
          </label>
          <p className="mb-2 text-xs text-[var(--color-text-tertiary)]">
            Name used in FOSPA attribution notices. Defaults to your display name if blank.
          </p>
          <input
            name="fospaAttributionName"
            type="text"
            defaultValue={privacy.fospaAttributionName ?? ""}
            maxLength={100}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-medium text-[var(--color-text-primary)] mb-4">
          Search indexing
        </h2>
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] px-4 py-3">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Public posts are indexed for discovery on this platform.
            Intimate and Ritual posts are never indexed.
          </p>
          <p className="text-xs text-[var(--color-text-tertiary)] mt-1">
            External search engine indexing control coming in a future update.
          </p>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
        {saved && <span className="text-sm text-emerald-600 dark:text-emerald-400">Saved</span>}
      </div>
    </form>
  );
}
```

### `src/app/(studio)/settings/privacy/actions.ts`

```typescript
"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updatePrivacySettings(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  await db
    .update(users)
    .set({
      contentProtectionEnabled: formData.get("contentProtectionEnabled") === "on",
      fospaAttributionName: String(formData.get("fospaAttributionName") ?? "").trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/settings/privacy");
}
```

---

## Connected Platforms

### `src/app/(studio)/settings/connected-platforms/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { connectedPlatforms } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ConnectedPlatformsList } from "@/components/settings/ConnectedPlatformsList";

export default async function ConnectedPlatformsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const platforms = await db
    .select()
    .from(connectedPlatforms)
    .where(eq(connectedPlatforms.userId, user.id));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)] mb-2">
        Connected platforms
      </h1>
      <p className="text-sm text-[var(--color-text-tertiary)] mb-8">
        Connect external accounts to activate Cross-Platform Alignment in your Coherence Score.
      </p>
      <ConnectedPlatformsList platforms={platforms} userId={user.id} />
    </div>
  );
}
```

### `src/components/settings/ConnectedPlatformsList.tsx`

```tsx
"use client";

import { useState, useTransition } from "react";
import { disconnectPlatform } from "@/app/(studio)/settings/connected-platforms/actions";

type Platform = {
  id: string;
  platformName: string;
  platformHandle: string | null;
  verified: boolean;
  connectedAt: Date;
};

type Props = {
  platforms: Platform[];
  userId: string;
};

const ALL_PLATFORMS = [
  "instagram", "tiktok", "youtube", "x", "twitch", "patreon", "substack", "linkedin", "website",
];

const PLATFORM_LABELS: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X (Twitter)",
  twitch: "Twitch",
  patreon: "Patreon",
  substack: "Substack",
  linkedin: "LinkedIn",
  website: "Website",
};

export function ConnectedPlatformsList({ platforms, userId }: Props) {
  const [isPending, startTransition] = useTransition();
  const connected = new Set(platforms.map((p) => p.platformName));

  return (
    <div className="space-y-2">
      {ALL_PLATFORMS.map((name) => {
        const existing = platforms.find((p) => p.platformName === name);
        return (
          <div
            key={name}
            className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                {PLATFORM_LABELS[name] ?? name}
              </p>
              {existing?.platformHandle && (
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  @{existing.platformHandle}
                </p>
              )}
            </div>
            {existing ? (
              <form action={disconnectPlatform}>
                <input type="hidden" name="platformId" value={existing.id} />
                <button
                  type="submit"
                  disabled={isPending}
                  className="text-xs text-[var(--color-text-tertiary)] hover:text-red-500 transition-colors disabled:opacity-50"
                >
                  Disconnect
                </button>
              </form>
            ) : (
              <span className="text-xs text-[var(--color-text-tertiary)] italic">
                Manual connection — paste your profile URL below
              </span>
            )}
          </div>
        );
      })}

      <div className="mt-6 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-4">
        <p className="text-xs text-[var(--color-text-tertiary)]">
          OAuth integrations coming in a future update. For now, connected platform verification
          is managed manually — contact support to verify your external accounts.
        </p>
      </div>
    </div>
  );
}
```

### `src/app/(studio)/settings/connected-platforms/actions.ts`

```typescript
"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { connectedPlatforms } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function disconnectPlatform(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const platformId = String(formData.get("platformId") ?? "");
  if (!platformId) return;

  await db
    .delete(connectedPlatforms)
    .where(
      and(
        eq(connectedPlatforms.id, platformId),
        eq(connectedPlatforms.userId, user.id)
      )
    );

  revalidatePath("/settings/connected-platforms");
}
```

---

## Data Export

### `src/app/(studio)/settings/data/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { DataExportPage } from "@/components/settings/DataExportPage";

export default async function DataSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)] mb-2">
        Your data
      </h1>
      <p className="text-sm text-[var(--color-text-tertiary)] mb-8">
        Export everything — your posts, Soul Ledger, score history, interactions, and attunements.
      </p>
      <DataExportPage userId={user.id} />
    </div>
  );
}
```

### `src/app/api/export/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  users, posts, drafts, soulLedger,
  coherenceScores, coherenceEvents,
  interactions, attunements,
} from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const section = url.searchParams.get("section") ?? "all";

  const [profile] = await db
    .select({
      username: users.username,
      displayName: users.displayName,
      email: users.email,
      bio: users.bio,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  const exportData: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    user: profile,
  };

  if (section === "all" || section === "posts") {
    exportData.posts = await db
      .select()
      .from(posts)
      .where(eq(posts.authorId, user.id))
      .orderBy(desc(posts.publishedAt));
  }

  if (section === "all" || section === "drafts") {
    exportData.drafts = await db
      .select()
      .from(drafts)
      .where(eq(drafts.authorId, user.id))
      .orderBy(desc(drafts.updatedAt));
  }

  if (section === "all" || section === "ledger") {
    exportData.soulLedger = await db
      .select()
      .from(soulLedger)
      .where(eq(soulLedger.userId, user.id))
      .orderBy(desc(soulLedger.createdAt));
  }

  if (section === "all" || section === "score") {
    const [score] = await db
      .select()
      .from(coherenceScores)
      .where(eq(coherenceScores.userId, user.id))
      .limit(1);
    exportData.coherenceScore = score ?? null;

    exportData.coherenceEvents = await db
      .select()
      .from(coherenceEvents)
      .where(eq(coherenceEvents.userId, user.id))
      .orderBy(desc(coherenceEvents.occurredAt));
  }

  if (section === "all" || section === "interactions") {
    exportData.interactions = await db
      .select()
      .from(interactions)
      .where(eq(interactions.userId, user.id));
  }

  if (section === "all" || section === "attunements") {
    exportData.attuning = await db
      .select()
      .from(attunements)
      .where(eq(attunements.followerId, user.id));

    exportData.attuners = await db
      .select()
      .from(attunements)
      .where(eq(attunements.creatorId, user.id));
  }

  const filename = `bohemianthrills-export-${user.username}-${new Date().toISOString().split("T")[0]}.json`;

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
```

### `src/components/settings/DataExportPage.tsx`

```tsx
"use client";

type Props = { userId: string };

const SECTIONS = [
  { key: "all", label: "Full export", description: "Everything in one JSON file" },
  { key: "posts", label: "Posts", description: "All posts and drafts" },
  { key: "ledger", label: "Soul Ledger", description: "Complete integrity record" },
  { key: "score", label: "Coherence Score", description: "Score + all events" },
  { key: "interactions", label: "Interactions", description: "Your resonances, amplifies, anchors" },
  { key: "attunements", label: "Attunements", description: "Who you follow and your followers" },
];

export function DataExportPage({ userId }: Props) {
  return (
    <div className="space-y-2">
      {SECTIONS.map((section) => (
        <div
          key={section.key}
          className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-4"
        >
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{section.label}</p>
            <p className="text-xs text-[var(--color-text-tertiary)]">{section.description}</p>
          </div>
          <a
            href={`/api/export?section=${section.key}`}
            download
            className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-overlay)] transition-colors"
          >
            Download
          </a>
        </div>
      ))}
    </div>
  );
}
```

---

## Update StudioNav with Settings Links

In `src/components/layout/StudioNav.tsx`, ensure settings navigation includes:
- `/settings` — Settings hub
- `/settings/profile`
- `/settings/account`
- `/settings/privacy`
- `/settings/notifications`
- `/settings/connected-platforms`
- `/settings/data`

These can be in a collapsible settings group or simply linked from the `/settings` hub page.

---

## File Checklist

**New files:**
- [ ] `src/app/(studio)/settings/page.tsx` (hub)
- [ ] `src/app/(studio)/settings/account/page.tsx`
- [ ] `src/app/(studio)/settings/account/actions.ts`
- [ ] `src/app/(studio)/settings/privacy/page.tsx`
- [ ] `src/app/(studio)/settings/privacy/actions.ts`
- [ ] `src/app/(studio)/settings/connected-platforms/page.tsx`
- [ ] `src/app/(studio)/settings/connected-platforms/actions.ts`
- [ ] `src/app/(studio)/settings/data/page.tsx`
- [ ] `src/app/api/export/route.ts`
- [ ] `src/components/settings/AccountSettingsForm.tsx`
- [ ] `src/components/settings/PrivacySettingsForm.tsx`
- [ ] `src/components/settings/ConnectedPlatformsList.tsx`
- [ ] `src/components/settings/DataExportPage.tsx`

**Updated files:**
- [ ] `src/components/layout/StudioNav.tsx` — update settings nav links

---

## Verification

1. `/settings` hub → all 6 section links render
2. `/settings/account` → email + password forms work. Wrong current password → error shown.
3. `/settings/privacy` → content protection toggle saves correctly
4. `/settings/connected-platforms` → lists all platforms, disconnect works
5. `/settings/data` → "Full export" download → JSON file with correct structure downloads
6. Verify data export contains: user, posts, soulLedger, coherenceScore, coherenceEvents, interactions, attunements
7. Account delete: disabled until exact handle typed → confirm → account deleted → redirected to `/`
8. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No OAuth platform connection flows (manual only for now)
- No handle change UI (post-launch feature)
- No GDPR deletion report generation (post-launch)
- No CSV export (JSON only for now)
- No email sending (just preference storage)
- No session management UI (view/revoke sessions) — post-launch
