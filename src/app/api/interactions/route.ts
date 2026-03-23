import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { interactions, posts, users } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { scoreAnchorReceived, scoreResonateReceived } from "@/lib/coherence";
import { createNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { postId, type } = body as {
    postId: string;
    type: "RESONATE" | "AMPLIFY" | "ANCHOR";
  };

  if (!postId || !["RESONATE", "AMPLIFY", "ANCHOR"].includes(type)) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }

  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId, status: posts.status })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.status, "published")))
    .limit(1);

  if (!post) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (post.authorId === user.id) {
    return NextResponse.json(
      { error: "Cannot interact with own post" },
      { status: 403 }
    );
  }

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
    await db
      .delete(interactions)
      .where(
        and(
          eq(interactions.userId, user.id),
          eq(interactions.postId, postId),
          eq(interactions.type, type)
        )
      );

    if (type === "RESONATE") {
      await db
        .update(posts)
        .set({
          resonanceCount: sql`GREATEST(0, ${posts.resonanceCount} - 1)`,
        })
        .where(eq(posts.id, postId));
    } else if (type === "AMPLIFY") {
      await db
        .update(posts)
        .set({
          amplifyCount: sql`GREATEST(0, ${posts.amplifyCount} - 1)`,
        })
        .where(eq(posts.id, postId));
    } else {
      await db
        .update(posts)
        .set({
          anchorCount: sql`GREATEST(0, ${posts.anchorCount} - 1)`,
        })
        .where(eq(posts.id, postId));
    }

    return NextResponse.json({ toggled: false });
  }

  await db.insert(interactions).values({
    userId: user.id,
    postId,
    type,
  });

  if (type === "RESONATE") {
    await db
      .update(posts)
      .set({ resonanceCount: sql`${posts.resonanceCount} + 1` })
      .where(eq(posts.id, postId));
    await scoreResonateReceived({ userId: post.authorId, postId }).catch(
      () => {}
    );
  } else if (type === "AMPLIFY") {
    await db
      .update(posts)
      .set({ amplifyCount: sql`${posts.amplifyCount} + 1` })
      .where(eq(posts.id, postId));
  } else {
    await db
      .update(posts)
      .set({ anchorCount: sql`${posts.anchorCount} + 1` })
      .where(eq(posts.id, postId));
    await scoreAnchorReceived({ userId: post.authorId, postId }).catch(() => {});
  }

  const [actor] = await db
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  await createNotification({
    userId: post.authorId,
    type:
      type === "RESONATE"
        ? "resonate"
        : type === "AMPLIFY"
          ? "amplify"
          : "anchor",
    actorId: user.id,
    actorHandle: actor?.username,
    referenceId: postId,
    referenceType: "post",
  }).catch(() => {});

  return NextResponse.json({ toggled: true });
}
