import { db } from "@/lib/db";
import { attunements, interactions, posts, users } from "@/lib/db/schema";
import {
  and,
  desc,
  eq,
  inArray,
  lt,
  or,
} from "drizzle-orm";

export type FeedAuthor = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type FeedPostWithAuthor = {
  post: typeof posts.$inferSelect;
  author: FeedAuthor;
};

export async function getAttunedCreatorIds(
  followerId: string
): Promise<string[]> {
  const rows = await db
    .select({ creatorId: attunements.creatorId })
    .from(attunements)
    .where(eq(attunements.followerId, followerId));
  return rows.map((r) => r.creatorId);
}

export async function getFeedPage(input: {
  viewerId: string | null;
  cursor?: string | null;
  limit?: number;
}): Promise<{ rows: FeedPostWithAuthor[]; nextCursor: string | null }> {
  const limit = input.limit ?? 20;
  const creatorIds = input.viewerId
    ? await getAttunedCreatorIds(input.viewerId)
    : [];

  const publishedOnly = eq(posts.status, "published");

  const baseFilter =
    creatorIds.length === 0
      ? and(eq(posts.visibility, "PUBLIC"), publishedOnly)
      : and(
          inArray(posts.authorId, creatorIds),
          or(
            eq(posts.visibility, "PUBLIC"),
            eq(posts.visibility, "INTIMATE"),
            eq(posts.visibility, "RITUAL")
          ),
          publishedOnly
        );

  let cursorPublished: Date | null = null;
  let cursorId: string | null = null;
  if (input.cursor) {
    const [c] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, input.cursor))
      .limit(1);
    if (c) {
      cursorPublished = c.publishedAt;
      cursorId = c.id;
    }
  }

  const pageFilter =
    cursorPublished && cursorId
      ? and(
          baseFilter,
          or(
            lt(posts.publishedAt, cursorPublished),
            and(
              eq(posts.publishedAt, cursorPublished),
              lt(posts.id, cursorId)
            )
          )
        )
      : baseFilter;

  const joined = await db
    .select()
    .from(posts)
    .innerJoin(users, eq(users.id, posts.authorId))
    .where(pageFilter)
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit + 1);

  const hasMore = joined.length > limit;
  const slice = hasMore ? joined.slice(0, limit) : joined;

  const rows: FeedPostWithAuthor[] = slice.map((row) => ({
    post: row.posts,
    author: {
      id: row.users.id,
      username: row.users.username,
      displayName: row.users.displayName,
      avatarUrl: row.users.avatarUrl,
    },
  }));

  const nextCursor =
    hasMore && slice.length > 0 ? slice[slice.length - 1]!.posts.id : null;

  return { rows, nextCursor };
}

export async function getViewerInteractionKeys(
  viewerId: string,
  postIds: string[]
): Promise<Set<string>> {
  if (postIds.length === 0) return new Set();
  const rows = await db
    .select()
    .from(interactions)
    .where(
      and(
        eq(interactions.userId, viewerId),
        inArray(interactions.postId, postIds)
      )
    );
  const set = new Set<string>();
  for (const r of rows) {
    set.add(`${r.postId}:${r.type}`);
  }
  return set;
}

export async function isAttuned(
  followerId: string,
  creatorId: string
): Promise<boolean> {
  const [row] = await db
    .select()
    .from(attunements)
    .where(
      and(
        eq(attunements.followerId, followerId),
        eq(attunements.creatorId, creatorId)
      )
    )
    .limit(1);
  return Boolean(row);
}
