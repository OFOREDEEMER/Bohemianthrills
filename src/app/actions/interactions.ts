"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attunements, interactions, posts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

type IType = "RESONATE" | "AMPLIFY" | "ANCHOR";

function applyCountDelta(
  row: typeof posts.$inferSelect,
  type: IType,
  delta: 1 | -1
): Pick<
  typeof posts.$inferSelect,
  "resonanceCount" | "amplifyCount" | "anchorCount"
> {
  const next = (n: number) => Math.max(0, n + delta);
  if (type === "RESONATE") {
    return {
      resonanceCount: next(row.resonanceCount),
      amplifyCount: row.amplifyCount,
      anchorCount: row.anchorCount,
    };
  }
  if (type === "AMPLIFY") {
    return {
      resonanceCount: row.resonanceCount,
      amplifyCount: next(row.amplifyCount),
      anchorCount: row.anchorCount,
    };
  }
  return {
    resonanceCount: row.resonanceCount,
    amplifyCount: row.amplifyCount,
    anchorCount: next(row.anchorCount),
  };
}

export async function toggleInteraction(postId: string, type: IType) {
  const { user } = await getSession();
  if (!user) {
    return { ok: false as const, needAuth: true };
  }

  await db.transaction(async (tx) => {
    const [post] = await tx
      .select()
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);
    if (!post) return;

    const [existing] = await tx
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
      await tx
        .delete(interactions)
        .where(
          and(
            eq(interactions.userId, user.id),
            eq(interactions.postId, postId),
            eq(interactions.type, type)
          )
        );
      await tx
        .update(posts)
        .set(applyCountDelta(post, type, -1))
        .where(eq(posts.id, postId));
    } else {
      await tx.insert(interactions).values({
        userId: user.id,
        postId,
        type,
      });
      await tx
        .update(posts)
        .set(applyCountDelta(post, type, 1))
        .where(eq(posts.id, postId));
    }
  });

  revalidatePath("/signal");
  return { ok: true as const };
}

export async function toggleAttunement(
  creatorId: string,
  creatorHandleForPath?: string
) {
  const { user } = await getSession();
  if (!user) {
    return { ok: false as const, needAuth: true };
  }
  if (user.id === creatorId) {
    return { ok: false as const, error: "self" as const };
  }

  const [existing] = await db
    .select()
    .from(attunements)
    .where(
      and(
        eq(attunements.followerId, user.id),
        eq(attunements.creatorId, creatorId)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .delete(attunements)
      .where(
        and(
          eq(attunements.followerId, user.id),
          eq(attunements.creatorId, creatorId)
        )
      );
  } else {
    await db.insert(attunements).values({
      followerId: user.id,
      creatorId,
    });
  }

  revalidatePath("/signal");
  if (creatorHandleForPath) {
    revalidatePath(`/${creatorHandleForPath}`);
  }
  return { ok: true as const, attuned: !existing };
}
