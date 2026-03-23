# Cursor Brief — Phase 10: Adaptive Navigation
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 9 complete (all Settings pages live)

---

## What This Brief Covers

Build the creator type system and adaptive navigation — the Studio silently adapts to how each creator works.

**What gets built:**
1. Creator type inference — read from existing posts and set `users.creatorType`
2. Creator type switcher — visible in Studio nav, lets creators explicitly set their type
3. Adaptive Studio toolbar — composer toolbar adapts per creator type
4. Named workspace profiles — creators can name and switch between workspaces
5. Multi-disciplinary mode — primary type default + detect secondary types

**Creator types supported at launch:**
- Writer/Intellectual
- Visual Artist
- Musician/Audio
- Filmmaker/Video
- Builder/Developer
- Maker/Product
- Educator/Coach
- Multi-disciplinary

**What adapts per type:**
- Studio toolbar (in Composer) — layout and available tools
- Analytics emphasis — what stats are surfaced first
- Studio nav secondary items — type-relevant quick links

**What does NOT adapt:**
- Composer itself stays consistent — only the toolbar and Studio nav shift
- Signal feed stays the same for all creators
- Profile layout stays consistent (visual grid for artists comes post-launch)

Do not build beyond what is in this brief.

---

## Design Principles (Locked)

- **Silent adaptation:** No announcements. The platform just works differently. Creator type inference happens in the background.
- **Creator agency:** Creators can always override the inferred type. Explicit choice wins over inference.
- **Multiple types simultaneously:** Primary type default. Multi-disciplinary creators can switch.
- **Named workspace profiles:** For multi-disciplinary creators — separate named "contexts" in the same account.
- **IDE-like for builders:** Builder/Developer type gets code blocks and GitHub-style emphasis in Composer.
- **Portfolio Post for visual artists:** Visual Artist type gets image-first composer with portfolio mode.

---

## Creator Type Inference API

### `src/lib/creator-type.ts`

```typescript
import { db } from "@/lib/db";
import { posts, users } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";

export type CreatorType =
  | "writer"
  | "visual_artist"
  | "musician"
  | "filmmaker"
  | "builder"
  | "maker"
  | "educator"
  | "multi";

export const CREATOR_TYPE_LABELS: Record<CreatorType, string> = {
  writer: "Writer / Intellectual",
  visual_artist: "Visual Artist",
  musician: "Musician / Audio",
  filmmaker: "Filmmaker / Video",
  builder: "Builder / Developer",
  maker: "Maker / Product",
  educator: "Educator / Coach",
  multi: "Multi-disciplinary",
};

export const CREATOR_TYPE_DESCRIPTIONS: Record<CreatorType, string> = {
  writer: "Long-form writing, essays, poetry, intellectual work",
  visual_artist: "Photography, illustration, design, visual art",
  musician: "Music, audio work, sound design, podcasts",
  filmmaker: "Video, film, animation, motion work",
  builder: "Code, software, open source, technical builds",
  maker: "Physical products, hardware, craftsmanship",
  educator: "Teaching, coaching, courses, guides",
  multi: "Work across multiple disciplines",
};

/**
 * Infer creator type from recent posts.
 * Checks media types and content signals.
 * This is heuristic — not definitive. Explicit user selection always wins.
 */
export async function inferCreatorType(userId: string): Promise<CreatorType | null> {
  const recentPosts = await db
    .select({ mediaType: posts.mediaType, content: posts.content })
    .from(posts)
    .where(eq(posts.authorId, userId))
    .orderBy(desc(posts.publishedAt))
    .limit(20);

  if (recentPosts.length < 3) return null; // Not enough signal yet

  const mediaCounts = { image: 0, video: 0, audio: 0, none: 0 };
  for (const p of recentPosts) {
    mediaCounts[p.mediaType as keyof typeof mediaCounts] =
      (mediaCounts[p.mediaType as keyof typeof mediaCounts] ?? 0) + 1;
  }

  // Simple heuristic: dominant media type
  if (mediaCounts.image > recentPosts.length * 0.5) return "visual_artist";
  if (mediaCounts.video > recentPosts.length * 0.4) return "filmmaker";
  if (mediaCounts.audio > recentPosts.length * 0.4) return "musician";

  // Check content signals (code blocks, technical language)
  const withCode = recentPosts.filter(
    (p) => p.content.includes("<code") || p.content.includes("<pre")
  ).length;
  if (withCode > recentPosts.length * 0.3) return "builder";

  // Default to writer for text-heavy creators
  if (mediaCounts.none > recentPosts.length * 0.7) return "writer";

  return "multi";
}

/**
 * Set the creator type explicitly. Called from the type switcher.
 */
export async function setCreatorType(userId: string, type: CreatorType): Promise<void> {
  await db
    .update(users)
    .set({ creatorType: type, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

/**
 * Run type inference and update the user's creatorType if it's not yet set.
 * Called as a background process after post publish (non-blocking).
 */
export async function maybeInferAndSetCreatorType(userId: string): Promise<void> {
  const [user] = await db
    .select({ creatorType: users.creatorType })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  // Only infer if not already explicitly set
  if (user?.creatorType) return;

  const inferred = await inferCreatorType(userId);
  if (inferred) {
    await db
      .update(users)
      .set({ creatorType: inferred, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }
}
```

---

## Wire Inference into Publish

### `src/app/(studio)/studio/content/new/actions.ts`

After `scorePostPublished()` call, add:

```typescript
import { maybeInferAndSetCreatorType } from "@/lib/creator-type";

// After scorePostPublished(...).catch(() => {}):
await maybeInferAndSetCreatorType(user.id).catch(() => {}); // Background, non-blocking
```

---

## Creator Type Switcher

### `src/app/api/creator-type/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { setCreatorType, CREATOR_TYPE_LABELS } from "@/lib/creator-type";
import type { CreatorType } from "@/lib/creator-type";

const VALID_TYPES = Object.keys(CREATOR_TYPE_LABELS) as CreatorType[];

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type } = await req.json() as { type: string };
  if (!VALID_TYPES.includes(type as CreatorType)) {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  await setCreatorType(user.id, type as CreatorType);
  return NextResponse.json({ type });
}
```

---

## Adaptive Studio Nav

### `src/components/layout/StudioNav.tsx`

Update to accept `creatorType` prop and show type-specific secondary nav items.

The server-side `StudioLayout` already fetches the user — extend it to also fetch `creatorType` and pass it to `StudioNav`.

**In `src/app/(studio)/layout.tsx`**, extend the user fetch:

```typescript
// Fetch creatorType from users table
const headerUser = user && session
  ? {
      username: user.username,
      displayName: user.displayName,
      // Add creatorType — requires db query here or expose from session
    }
  : null;
```

Since the Lucia session doesn't include creatorType, do a db lookup in the layout:

```typescript
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

// After getSession():
let creatorType: string | null = null;
if (user && session) {
  const [u] = await db
    .select({ creatorType: users.creatorType })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);
  creatorType = u?.creatorType ?? null;
}
```

Then pass `creatorType` to `StudioNav`.

**In `StudioNav`**, add adaptive sections:

```typescript
const TYPE_NAV_EXTRAS: Record<string, Array<{ href: string; label: string }>> = {
  builder: [
    { href: "/studio/content/new?mode=project", label: "New project post" },
  ],
  visual_artist: [
    { href: "/studio/content/new?mode=portfolio", label: "New portfolio post" },
  ],
  musician: [
    { href: "/studio/content/new?mode=audio", label: "New audio post" },
  ],
  filmmaker: [
    { href: "/studio/content/new?mode=video", label: "New video post" },
  ],
  educator: [
    { href: "/studio/content/new?mode=guide", label: "New guide" },
  ],
};
```

Show these extras only if `creatorType` matches. For `multi`, show nothing extra (they use the mode switcher directly).

---

## Creator Type Switcher UI in Studio Nav

Add a type switcher below the main nav items in `StudioNav`:

```tsx
"use client";

// Add CreatorTypeSwitcher component to StudioNav:

import { useState } from "react";
import { CREATOR_TYPE_LABELS, CREATOR_TYPE_DESCRIPTIONS } from "@/lib/creator-type";
import type { CreatorType } from "@/lib/creator-type";

function CreatorTypeSwitcher({ currentType }: { currentType: string | null }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const label = currentType
    ? CREATOR_TYPE_LABELS[currentType as CreatorType]
    : "Set creator type";

  async function select(type: CreatorType) {
    setPending(true);
    try {
      await fetch("/api/creator-type", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      // Reload to update adaptive nav
      window.location.reload();
    } finally {
      setPending(false);
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={pending}
        className="w-full text-left px-3 py-2 text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] transition-colors"
      >
        ◈ {label}
      </button>
      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-64 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-base)] shadow-lg z-50 py-1">
          {(Object.entries(CREATOR_TYPE_LABELS) as [CreatorType, string][]).map(([type, typeLabel]) => (
            <button
              key={type}
              onClick={() => select(type)}
              className={`w-full text-left px-4 py-2.5 text-sm hover:bg-[var(--color-surface-raised)] transition-colors ${
                currentType === type ? "text-[var(--color-accent)]" : "text-[var(--color-text-primary)]"
              }`}
            >
              {typeLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## Adaptive Composer Toolbar

### `src/components/composer/ComposerToolbar.tsx`

Create this component. It's rendered inside the Composer (`compose-client.tsx`) and adapts based on `creatorType`.

```tsx
type Props = {
  creatorType: string | null;
};

type ToolbarItem = {
  id: string;
  label: string;
  action: () => void;
};

export function ComposerToolbar({ creatorType }: Props) {
  // Base toolbar items are handled by Tiptap toolbar in compose-client.tsx
  // This component adds type-specific extensions below the main toolbar

  if (!creatorType || creatorType === "writer") return null; // Writer/default: no extras

  const extras: Array<{ label: string; hint: string }> = [];

  if (creatorType === "builder") {
    extras.push(
      { label: "Code block", hint: "Insert a fenced code block" },
      { label: "Project mode", hint: "Switch to project post format" }
    );
  } else if (creatorType === "visual_artist") {
    extras.push(
      { label: "Portfolio mode", hint: "Image-first layout for visual work" }
    );
  } else if (creatorType === "educator") {
    extras.push(
      { label: "Guide format", hint: "Structured guide with sections" }
    );
  }

  if (extras.length === 0) return null;

  return (
    <div className="flex items-center gap-2 border-t border-[var(--color-border-subtle)] pt-2 mt-1">
      {extras.map((item) => (
        <button
          key={item.label}
          type="button"
          title={item.hint}
          className="rounded px-2 py-1 text-xs text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-raised)] hover:text-[var(--color-text-primary)] transition-colors"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
```

**Wire into compose-client.tsx:** Import `ComposerToolbar` and render it inside the Composer form, below the Tiptap toolbar. Pass `creatorType` as a prop. The compose-client is a client component, so it needs `creatorType` passed as a prop from the server page (which fetches it from the DB).

---

## Named Workspaces

### `src/app/api/workspaces/route.ts`

The `creator_workspaces` table already exists in the schema. Build basic CRUD:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { creatorWorkspaces } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const { user, session } = await getSession();
  if (!user || !session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const workspaces = await db
    .select()
    .from(creatorWorkspaces)
    .where(eq(creatorWorkspaces.userId, user.id));

  return NextResponse.json({ workspaces });
}

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { name, creatorType } = await req.json() as { name: string; creatorType: string };
  if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const [ws] = await db
    .insert(creatorWorkspaces)
    .values({
      userId: user.id,
      name: name.trim().slice(0, 80),
      creatorType: creatorType ?? null,
    })
    .returning();

  return NextResponse.json({ workspace: ws });
}

export async function DELETE(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { workspaceId } = await req.json() as { workspaceId: string };

  await db
    .delete(creatorWorkspaces)
    .where(
      eq(creatorWorkspaces.id, workspaceId)
      // Note: add userId check — use `and()` import
    );

  return NextResponse.json({ deleted: true });
}
```

**Fix the DELETE:** Import `and` and add:
```typescript
import { and, eq } from "drizzle-orm";
// ...
await db.delete(creatorWorkspaces).where(
  and(eq(creatorWorkspaces.id, workspaceId), eq(creatorWorkspaces.userId, user.id))
);
```

---

## Workspace Switcher in StudioNav

Add a workspace section to `StudioNav` below the creator type switcher. Show current active workspace (if any) + "Manage workspaces" link.

For Phase 10, just show workspace names as a switcher in the nav. The full workspace profile system (with separate analytics per workspace) is a post-launch depth feature.

```tsx
// Simple workspace list in StudioNav
// Fetch workspaces server-side in StudioLayout and pass to StudioNav
// Show as a compact list below creator type switcher
// Active workspace name shown with ◈ prefix
// Clicking another workspace name = sets it as active (cookie or URL param approach post-launch)
// "New workspace" → opens modal or navigates to a settings page
```

For Phase 10, the workspace switcher is a **stub** — shows the list but switching doesn't change the Studio behavior yet. Functional workspace context (separate analytics, separate draft lists) comes post-launch.

---

## File Checklist

**New files:**
- [ ] `src/lib/creator-type.ts`
- [ ] `src/app/api/creator-type/route.ts`
- [ ] `src/app/api/workspaces/route.ts`
- [ ] `src/components/composer/ComposerToolbar.tsx`

**Updated files:**
- [ ] `src/app/(studio)/studio/content/new/actions.ts` — add `maybeInferAndSetCreatorType`
- [ ] `src/app/(studio)/layout.tsx` — fetch creatorType, pass to StudioNav
- [ ] `src/components/layout/StudioNav.tsx` — add CreatorTypeSwitcher + adaptive nav items + workspace stub
- [ ] `src/app/(studio)/studio/content/new/compose-client.tsx` — add ComposerToolbar

---

## Verification

1. Publish 5+ posts with images → `users.creatorType` set to `visual_artist` (check DB)
2. Studio nav shows "Visual Artist" in type switcher
3. Composer shows "Portfolio mode" toolbar button for visual artists
4. Open type switcher → select "Builder" → nav updates to show "New project post" extra
5. Publish a post with code blocks as Builder → `builder` type detected on inference
6. `POST /api/creator-type` with `{ type: "educator" }` → confirmed in DB
7. Workspace API: POST creates workspace, GET returns list, DELETE removes it
8. Studio nav shows workspace section (stub with workspace names)
9. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No per-workspace analytics isolation — workspaces are named but share analytics (post-launch)
- No workspace-specific draft filtering — post-launch
- No automatic type switching mid-session — user must explicitly switch
- No content type grid (visual portfolio layout) — post-launch visual artist depth
- No GitHub integration for builders — post-launch
- No IDE-style code editor — Tiptap code block is sufficient for Phase 10
- No type-specific onboarding flows — post-launch
