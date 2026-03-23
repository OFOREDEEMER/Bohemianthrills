# Cursor Brief — Phase 7: Content Management
**Issued by:** Claude Code (sovereign build governor)
**Date:** 2026-03-22
**Codebase:** `~/Desktop/Bohemian Thrills — Creator Platform (bohemianthrills.xyz)/app/`
**Spec authority:** `architect-specs/bohemianthrills_xyz_creator_workspace_spec.md`
**Prerequisite:** Phase 6 complete (Score Dashboard live)

---

## What This Brief Covers

Build the creator's Content Management surface — where creators view and manage everything they've published, scheduled, and drafted.

**Surfaces:**
1. `/studio/content` — Published posts list with status, stats, and actions
2. `/studio/content/[id]` — Single post view with edit, archive, delete
3. `/studio/content/scheduled` — Scheduled posts queue
4. `/studio/content/drafts` — All drafts (full list, beyond the 5 on Studio Landing)
5. Interaction actions: Resonate, Amplify, Anchor on Signal feed posts
6. Block action — accessible from profile and from post context menus (silent block)
7. Attunement request flow — approval-mode attunement gates

Do not build beyond what is in this brief.

---

## Content Management Page

### `src/app/(studio)/studio/content/page.tsx`

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { eq, and, desc, ne } from "drizzle-orm";
import { ContentList } from "@/components/content/ContentList";

export default async function ContentPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const published = await db
    .select({
      id: posts.id,
      content: posts.content,
      contentMode: posts.contentMode,
      visibility: posts.visibility,
      status: posts.status,
      resonanceCount: posts.resonanceCount,
      amplifyCount: posts.amplifyCount,
      anchorCount: posts.anchorCount,
      publishedAt: posts.publishedAt,
      scheduledFor: posts.scheduledFor,
    })
    .from(posts)
    .where(
      and(
        eq(posts.authorId, user.id),
        ne(posts.status, "deleted")
      )
    )
    .orderBy(desc(posts.publishedAt))
    .limit(100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          Content
        </h1>
        <a
          href="/studio/content/new"
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          New
        </a>
      </div>
      <ContentList posts={published} />
    </div>
  );
}
```

---

### `src/components/content/ContentList.tsx`

```tsx
"use client";

import Link from "next/link";
import { formatRelativeTime } from "@/lib/relative-time";

type Post = {
  id: string;
  content: string;
  contentMode: string;
  visibility: string;
  status: string;
  resonanceCount: number;
  amplifyCount: number;
  anchorCount: number;
  publishedAt: Date;
  scheduledFor: Date | null;
};

const STATUS_LABELS: Record<string, string> = {
  published: "Published",
  scheduled: "Scheduled",
  draft: "Draft",
  archived: "Archived",
  deleted: "Deleted",
};

const VISIBILITY_LABELS: Record<string, string> = {
  PUBLIC: "Public",
  INTIMATE: "Intimate",
  RITUAL: "Ritual",
};

const CONTENT_MODE_LABELS: Record<string, string> = {
  HUMAN: "Human",
  CO_CREATION: "Co-creation",
  AI: "AI",
};

function contentPreview(html: string, maxLen = 80): string {
  const plain = html.replace(/<[^>]*>/g, "").trim();
  return plain.length > maxLen ? plain.slice(0, maxLen) + "…" : plain;
}

export function ContentList({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-tertiary)]">
        No posts yet.{" "}
        <Link href="/studio/content/new" className="text-[var(--color-accent)] hover:underline">
          Create your first post.
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {/* Tab filters */}
      <div className="flex gap-4 border-b border-[var(--color-border-subtle)] pb-4 mb-6 text-sm text-[var(--color-text-tertiary)]">
        <span>All ({posts.length})</span>
        <span>{posts.filter(p => p.status === "published").length} published</span>
        <span>{posts.filter(p => p.status === "scheduled").length} scheduled</span>
        <span>{posts.filter(p => p.status === "archived").length} archived</span>
      </div>

      {posts.map((post) => (
        <Link
          key={post.id}
          href={`/studio/content/${post.id}`}
          className="block rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-4 hover:bg-[var(--color-surface-overlay)] transition-colors"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm text-[var(--color-text-primary)] min-w-0 truncate">
              {contentPreview(post.content)}
            </p>
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-xs text-[var(--color-text-tertiary)]">
                {VISIBILITY_LABELS[post.visibility] ?? post.visibility}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  post.status === "published"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                    : post.status === "scheduled"
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                    : "bg-[var(--color-surface-overlay)] text-[var(--color-text-tertiary)]"
                }`}
              >
                {STATUS_LABELS[post.status] ?? post.status}
              </span>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-4 text-xs text-[var(--color-text-tertiary)]">
            <span>{formatRelativeTime(post.publishedAt.toISOString())}</span>
            {post.resonanceCount > 0 && <span>{post.resonanceCount} resonances</span>}
            {post.anchorCount > 0 && <span>{post.anchorCount} anchors</span>}
            <span>{CONTENT_MODE_LABELS[post.contentMode] ?? post.contentMode}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
```

---

## Single Post Management Page

### `src/app/(studio)/studio/content/[id]/page.tsx`

```tsx
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { sanitizePostHtml } from "@/lib/sanitize-html";
import { formatRelativeTime } from "@/lib/relative-time";
import { PostActions } from "@/components/content/PostActions";

interface Props {
  params: { id: string };
}

export default async function ContentPostPage({ params }: Props) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [post] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.id, params.id), eq(posts.authorId, user.id)))
    .limit(1);

  if (!post || post.status === "deleted") notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <a
          href="/studio/content"
          className="text-sm text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
        >
          ← Content
        </a>
      </div>

      <article className="mb-8">
        <div
          className="prose prose-sm max-w-none text-[var(--color-text-primary)]"
          dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }}
        />
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--color-text-tertiary)]">
          <span>{formatRelativeTime(post.publishedAt.toISOString())}</span>
          <span>{post.visibility}</span>
          <span>{post.contentMode}</span>
          <span>{post.resonanceCount} resonances</span>
          <span>{post.amplifyCount} amplifies</span>
          <span>{post.anchorCount} anchors</span>
        </div>
        {post.contentHash && (
          <p className="mt-2 font-mono text-xs text-[var(--color-text-tertiary)]">
            Hash: {post.contentHash.slice(0, 16)}…
          </p>
        )}
      </article>

      <PostActions postId={post.id} status={post.status} />
    </div>
  );
}
```

---

### `src/components/content/PostActions.tsx`

```tsx
"use client";

import { useTransition } from "react";
import { archivePost, deletePost } from "@/app/(studio)/studio/content/actions";

type Props = {
  postId: string;
  status: string;
};

export function PostActions({ postId, status }: Props) {
  const [isPending, startTransition] = useTransition();

  if (status === "archived") {
    return (
      <div className="flex gap-3">
        <span className="text-sm text-[var(--color-text-tertiary)]">Archived</span>
        <form action={deletePost}>
          <input type="hidden" name="postId" value={postId} />
          <button
            type="submit"
            disabled={isPending}
            className="text-sm text-red-500 hover:text-red-600 disabled:opacity-50"
            onClick={(e) => {
              if (!confirm("Delete permanently? This cannot be undone. Your integrity record will retain the event.")) {
                e.preventDefault();
              }
            }}
          >
            Delete permanently
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex gap-4">
      <a
        href={`/studio/content/new?edit=${postId}`}
        className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-raised)] transition-colors"
      >
        Edit
      </a>
      <form action={archivePost}>
        <input type="hidden" name="postId" value={postId} />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 py-2 text-sm text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-raised)] disabled:opacity-50 transition-colors"
        >
          Archive
        </button>
      </form>
    </div>
  );
}
```

---

## Content Actions

### `src/app/(studio)/studio/content/actions.ts`

Create this file:

```typescript
"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function archivePost(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const postId = String(formData.get("postId") ?? "");
  if (!postId) return;

  // Verify ownership before mutating
  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.authorId, user.id)))
    .limit(1);

  if (!post) return;

  await db
    .update(posts)
    .set({ status: "archived" })
    .where(eq(posts.id, postId));

  revalidatePath("/studio/content");
  revalidatePath(`/studio/content/${postId}`);
  revalidatePath("/signal");
}

export async function deletePost(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const postId = String(formData.get("postId") ?? "");
  if (!postId) return;

  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId, status: posts.status })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.authorId, user.id)))
    .limit(1);

  if (!post) return;

  // Only allow delete if already archived — two-step soft delete
  if (post.status !== "archived") return;

  await db
    .update(posts)
    .set({ status: "deleted", deletedAt: new Date() })
    .where(eq(posts.id, postId));

  // Note: Soul Ledger stamp for content_published was created at publish time
  // and is immutable — it remains in the ledger even after deletion. This is by design.

  revalidatePath("/studio/content");
  revalidatePath("/signal");
  redirect("/studio/content");
}
```

---

## Interaction Actions on Signal Feed

### `src/app/api/interactions/route.ts`

Create this API route for toggling interactions (Resonate, Amplify, Anchor):

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { interactions, posts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { scoreResonateReceived, scoreAnchorReceived } from "@/lib/coherence";

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { postId, type } = body as { postId: string; type: "RESONATE" | "AMPLIFY" | "ANCHOR" };

  if (!postId || !["RESONATE", "AMPLIFY", "ANCHOR"].includes(type)) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }

  // Verify post exists and is published
  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId, status: posts.status })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.status, "published")))
    .limit(1);

  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Can't interact with your own posts
  if (post.authorId === user.id) {
    return NextResponse.json({ error: "Cannot interact with own post" }, { status: 403 });
  }

  // Check if interaction already exists (toggle)
  const [existing] = await db
    .select()
    .from(interactions)
    .where(
      and(
        eq(interactions.userId, user.id),
        eq(interactions.postId, postId),
        eq(interactions.type, type)
      )
    )
    .limit(1);

  if (existing) {
    // Remove interaction
    await db.delete(interactions).where(
      and(
        eq(interactions.userId, user.id),
        eq(interactions.postId, postId),
        eq(interactions.type, type)
      )
    );

    // Decrement denormalized count
    const countField =
      type === "RESONATE" ? posts.resonanceCount :
      type === "AMPLIFY" ? posts.amplifyCount :
      posts.anchorCount;

    await db
      .update(posts)
      .set({ [countField.name]: db.sql`${countField} - 1` })
      .where(eq(posts.id, postId));

    return NextResponse.json({ toggled: false });
  }

  // Add interaction
  await db.insert(interactions).values({
    userId: user.id,
    postId,
    type,
  });

  // Increment denormalized count
  const countColumn =
    type === "RESONATE" ? "resonance_count" :
    type === "AMPLIFY" ? "amplify_count" :
    "anchor_count";

  await db.execute(
    db.sql`UPDATE posts SET ${db.sql.raw(countColumn)} = ${db.sql.raw(countColumn)} + 1 WHERE id = ${postId}`
  );

  // Fire coherence scoring for the post author (non-blocking)
  if (type === "RESONATE") {
    await scoreResonateReceived({ userId: post.authorId, postId }).catch(() => {});
  } else if (type === "ANCHOR") {
    await scoreAnchorReceived({ userId: post.authorId, postId }).catch(() => {});
  }

  return NextResponse.json({ toggled: true });
}
```

**Note on raw SQL increment:** Drizzle ORM v0.28+ supports `sql` tagged template for raw increments. Use the pattern shown above. If the Drizzle version in this project handles it differently, use:
```typescript
import { sql } from "drizzle-orm";
await db.update(posts).set({ resonanceCount: sql`${posts.resonanceCount} + 1` }).where(eq(posts.id, postId));
```

---

## Block Action

### `src/app/api/blocks/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { blocks, attunements } from "@/lib/db/schema";
import { and, eq, or } from "drizzle-orm";
import { scoreBlockReceived } from "@/lib/coherence";

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { targetUserId } = await req.json() as { targetUserId: string };
  if (!targetUserId || targetUserId === user.id) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }

  // Insert block (silent — blocked user never notified)
  await db
    .insert(blocks)
    .values({ blockerId: user.id, blockedId: targetUserId })
    .onConflictDoNothing();

  // Remove any attunement relationships in both directions
  await db.delete(attunements).where(
    or(
      and(eq(attunements.followerId, user.id), eq(attunements.creatorId, targetUserId)),
      and(eq(attunements.followerId, targetUserId), eq(attunements.creatorId, user.id))
    )
  );

  // Score signal for the blocked user's conduct dimension (non-blocking)
  await scoreBlockReceived({ userId: targetUserId }).catch(() => {});

  return NextResponse.json({ blocked: true });
}

export async function DELETE(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { targetUserId } = await req.json() as { targetUserId: string };

  await db.delete(blocks).where(
    and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, targetUserId))
  );

  return NextResponse.json({ unblocked: true });
}
```

---

## Attunement Request Flow (Approval Mode)

### `src/app/api/attunements/route.ts`

Create this API route to handle attunement:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attunements, attunementRequests, users, blocks } from "@/lib/db/schema";
import { and, eq, or } from "drizzle-orm";

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { creatorId } = await req.json() as { creatorId: string };
  if (!creatorId || creatorId === user.id) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }

  // Check if viewer is blocked
  const [blockRecord] = await db
    .select()
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, creatorId), eq(blocks.blockedId, user.id)),
        and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, creatorId))
      )
    )
    .limit(1);

  if (blockRecord) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Fetch creator's attunement mode
  const [creator] = await db
    .select({ attunementMode: users.attunementMode })
    .from(users)
    .where(eq(users.id, creatorId))
    .limit(1);

  if (!creator) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (creator.attunementMode === "closed") {
    return NextResponse.json({ error: "Closed" }, { status: 403 });
  }

  if (creator.attunementMode === "approval") {
    // Create an attunement request (pending creator approval)
    await db
      .insert(attunementRequests)
      .values({ requesterId: user.id, creatorId, status: "pending" })
      .onConflictDoNothing();
    return NextResponse.json({ status: "pending" });
  }

  // Open mode — instant attunement
  await db
    .insert(attunements)
    .values({ followerId: user.id, creatorId })
    .onConflictDoNothing();

  // Increment follower/following counts
  await db.execute(
    db.sql`UPDATE users SET follower_count = follower_count + 1 WHERE id = ${creatorId}`
  );
  await db.execute(
    db.sql`UPDATE users SET following_count = following_count + 1 WHERE id = ${user.id}`
  );

  return NextResponse.json({ status: "attuned" });
}

export async function DELETE(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { creatorId } = await req.json() as { creatorId: string };

  const [existing] = await db
    .select()
    .from(attunements)
    .where(and(eq(attunements.followerId, user.id), eq(attunements.creatorId, creatorId)))
    .limit(1);

  if (existing) {
    await db.delete(attunements).where(
      and(eq(attunements.followerId, user.id), eq(attunements.creatorId, creatorId))
    );
    await db.execute(
      db.sql`UPDATE users SET follower_count = GREATEST(0, follower_count - 1) WHERE id = ${creatorId}`
    );
    await db.execute(
      db.sql`UPDATE users SET following_count = GREATEST(0, following_count - 1) WHERE id = ${user.id}`
    );
  }

  return NextResponse.json({ status: "unattuned" });
}
```

### `src/app/api/attunements/requests/route.ts`

Creator endpoint to approve/reject pending attunement requests:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attunements, attunementRequests, users } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

// GET: List pending requests for the session user (as creator)
export async function GET(_req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pending = await db
    .select({
      id: attunementRequests.id,
      requesterId: attunementRequests.requesterId,
      createdAt: attunementRequests.createdAt,
    })
    .from(attunementRequests)
    .where(
      and(
        eq(attunementRequests.creatorId, user.id),
        eq(attunementRequests.status, "pending")
      )
    );

  return NextResponse.json({ requests: pending });
}

// POST: Approve or reject a request
export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { requestId, action } = await req.json() as {
    requestId: string;
    action: "approve" | "reject";
  };

  const [request] = await db
    .select()
    .from(attunementRequests)
    .where(
      and(
        eq(attunementRequests.id, requestId),
        eq(attunementRequests.creatorId, user.id),
        eq(attunementRequests.status, "pending")
      )
    )
    .limit(1);

  if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "approve") {
    await db.insert(attunements).values({
      followerId: request.requesterId,
      creatorId: user.id,
    }).onConflictDoNothing();

    await db.execute(
      db.sql`UPDATE users SET follower_count = follower_count + 1 WHERE id = ${user.id}`
    );
    await db.execute(
      db.sql`UPDATE users SET following_count = following_count + 1 WHERE id = ${request.requesterId}`
    );
  }

  await db
    .update(attunementRequests)
    .set({ status: action === "approve" ? "approved" : "declined" })
    .where(eq(attunementRequests.id, requestId));

  return NextResponse.json({ status: action === "approve" ? "approved" : "declined" });
}
```

---

## Update AttuneButton to use new API

### `src/components/profile/AttuneButton.tsx`

This component currently calls a server action. Update it to call the `/api/attunements` endpoint instead, so it can handle all three attunement modes (open / approval / closed) and return proper state.

```tsx
"use client";

import { useState } from "react";

type Props = {
  creatorId: string;
  creatorHandle: string;
  viewerId: string | null;
  initialAttuned: boolean;
};

export function AttuneButton({ creatorId, viewerId, initialAttuned }: Props) {
  const [attuned, setAttuned] = useState(initialAttuned);
  const [pending, setPending] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  if (!viewerId) {
    return (
      <a
        href="/sign-in"
        className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-raised)] transition-colors"
      >
        Attune
      </a>
    );
  }

  if (viewerId === creatorId) return null;

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      if (attuned) {
        const res = await fetch("/api/attunements", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId }),
        });
        if (res.ok) setAttuned(false);
      } else {
        const res = await fetch("/api/attunements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId }),
        });
        const data = await res.json();
        if (data.status === "attuned") {
          setAttuned(true);
        } else if (data.status === "pending") {
          setRequestSent(true);
        } else if (data.error === "Closed") {
          // Creator closed attunements — button stays as is
        }
      }
    } finally {
      setPending(false);
    }
  }

  if (requestSent) {
    return (
      <span className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-sm text-[var(--color-text-tertiary)]">
        Requested
      </span>
    );
  }

  return (
    <button
      onClick={toggle}
      disabled={pending}
      className={`rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
        attuned
          ? "border-[var(--color-border-default)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-raised)]"
          : "border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)]/5"
      }`}
    >
      {attuned ? "Attuned" : "Attune"}
    </button>
  );
}
```

---

## Feed Interaction Buttons

### `src/components/feed/InteractionBar.tsx`

Create this component for use on Signal feed posts and profile post listings:

```tsx
"use client";

import { useState } from "react";

type Props = {
  postId: string;
  initialCounts: {
    resonance: number;
    amplify: number;
    anchor: number;
  };
  initialStates: {
    resonated: boolean;
    amplified: boolean;
    anchored: boolean;
  };
  viewerId: string | null;
};

export function InteractionBar({ postId, initialCounts, initialStates, viewerId }: Props) {
  const [counts, setCounts] = useState(initialCounts);
  const [states, setStates] = useState(initialStates);

  async function interact(type: "RESONATE" | "AMPLIFY" | "ANCHOR") {
    if (!viewerId) return;

    const res = await fetch("/api/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, type }),
    });

    if (!res.ok) return;
    const data = await res.json();

    const key = type === "RESONATE" ? "resonated" : type === "AMPLIFY" ? "amplified" : "anchored";
    const countKey = type === "RESONATE" ? "resonance" : type === "AMPLIFY" ? "amplify" : "anchor";

    setStates((s) => ({ ...s, [key]: data.toggled }));
    setCounts((c) => ({
      ...c,
      [countKey]: data.toggled ? c[countKey as keyof typeof c] + 1 : c[countKey as keyof typeof c] - 1,
    }));
  }

  return (
    <div className="flex items-center gap-4 mt-3">
      <InteractionBtn
        active={states.resonated}
        count={counts.resonance}
        label="Resonate"
        symbol="◇"
        onClick={() => interact("RESONATE")}
        disabled={!viewerId}
      />
      <InteractionBtn
        active={states.amplified}
        count={counts.amplify}
        label="Amplify"
        symbol="↑"
        onClick={() => interact("AMPLIFY")}
        disabled={!viewerId}
      />
      <InteractionBtn
        active={states.anchored}
        count={counts.anchor}
        label="Anchor"
        symbol="△"
        onClick={() => interact("ANCHOR")}
        disabled={!viewerId}
      />
    </div>
  );
}

function InteractionBtn({
  active,
  count,
  label,
  symbol,
  onClick,
  disabled,
}: {
  active: boolean;
  count: number;
  label: string;
  symbol: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex items-center gap-1.5 text-xs transition-colors disabled:cursor-default ${
        active
          ? "text-[var(--color-accent)]"
          : "text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
      } disabled:hover:text-[var(--color-text-tertiary)]`}
    >
      <span className="font-mono">{symbol}</span>
      {count > 0 && <span className="tabular-nums">{count}</span>}
    </button>
  );
}
```

---

## Wire InteractionBar into Signal Feed

### `src/app/(signal)/signal/page.tsx`

Read this file first. Find where post cards are rendered and add `<InteractionBar>` below each post's content. Pass the post's resonance/amplify/anchor counts and the viewerId. For initial interaction states (whether the viewer has already reacted), you'll need to fetch them from the `interactions` table for the authenticated viewer.

Pattern for fetching interaction states for a list of posts:

```typescript
// After fetching posts, if viewer is authenticated:
const postIds = posts.map(p => p.id);
const viewerInteractions = viewerId
  ? await db
      .select({ postId: interactions.postId, type: interactions.type })
      .from(interactions)
      .where(
        and(
          eq(interactions.userId, viewerId),
          inArray(interactions.postId, postIds)
        )
      )
  : [];

// Build a lookup map
const interactionMap = new Map<string, Set<string>>();
for (const i of viewerInteractions) {
  if (!interactionMap.has(i.postId)) interactionMap.set(i.postId, new Set());
  interactionMap.get(i.postId)!.add(i.type);
}
```

---

## File Checklist

**New files:**
- [ ] `src/app/(studio)/studio/content/page.tsx`
- [ ] `src/app/(studio)/studio/content/[id]/page.tsx`
- [ ] `src/app/(studio)/studio/content/actions.ts`
- [ ] `src/components/content/ContentList.tsx`
- [ ] `src/components/content/PostActions.tsx`
- [ ] `src/app/api/interactions/route.ts`
- [ ] `src/app/api/blocks/route.ts`
- [ ] `src/app/api/attunements/route.ts`
- [ ] `src/app/api/attunements/requests/route.ts`
- [ ] `src/components/feed/InteractionBar.tsx`

**Updated files:**
- [ ] `src/components/profile/AttuneButton.tsx` — migrated to API route
- [ ] `src/app/(signal)/signal/page.tsx` — add InteractionBar to feed posts
- [ ] `src/components/layout/StudioNav.tsx` — add "Content" nav link at `/studio/content`

---

## Verification

1. `/studio/content` — lists all your published posts, correct status badges
2. Click a post → `/studio/content/[id]` shows post + Archive button
3. Archive → status changes to Archived → Delete permanently button appears
4. Delete permanently → requires archive first (two-step) → redirects to `/studio/content`
5. Signal feed — Resonate / Amplify / Anchor buttons render on each post
6. Click Resonate → count increments → click again → decrements (toggle)
7. Can't interact with own posts (buttons disabled or hidden for owner)
8. Block: POST to `/api/blocks` → removes attunement both ways → block stored silently
9. Attune (open mode) → instant attunement
10. Attune (approval mode) → button changes to "Requested"
11. `npm run build` passes with no type errors

---

## What NOT to Build in This Phase

- No content editing UI (edit page is linked as stub — editing posts is a post-MVP feature)
- No bulk operations (multi-select delete/archive) — post-launch
- No scheduled post queue page (`/studio/content/scheduled`) — add as stub only if needed to avoid broken nav link
- No media management (managing uploaded files) — Phase 2 covered upload, management is post-launch
- No post version history viewer — versions are stored in DB but UI is post-launch
- No report/flag mechanism — post-launch moderation
