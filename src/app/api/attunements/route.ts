import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attunements, attunementRequests, blocks, users } from "@/lib/db/schema";
import { and, eq, or, sql } from "drizzle-orm";
import { createNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { creatorId } = (await req.json()) as { creatorId: string };
  if (!creatorId || creatorId === user.id) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }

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

  const [alreadyAttuned] = await db
    .select()
    .from(attunements)
    .where(
      and(eq(attunements.followerId, user.id), eq(attunements.creatorId, creatorId))
    )
    .limit(1);

  if (alreadyAttuned) {
    return NextResponse.json({ status: "attuned" });
  }

  const [creator] = await db
    .select({ attunementMode: users.attunementMode })
    .from(users)
    .where(eq(users.id, creatorId))
    .limit(1);

  if (!creator) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (creator.attunementMode === "closed") {
    return NextResponse.json({ error: "Closed" }, { status: 403 });
  }

  if (creator.attunementMode === "approval") {
    const [pendingRow] = await db
      .select()
      .from(attunementRequests)
      .where(
        and(
          eq(attunementRequests.requesterId, user.id),
          eq(attunementRequests.creatorId, creatorId),
          eq(attunementRequests.status, "pending")
        )
      )
      .limit(1);

    if (pendingRow) {
      return NextResponse.json({ status: "pending" });
    }

    const insertedReq = await db
      .insert(attunementRequests)
      .values({ requesterId: user.id, creatorId, status: "pending" })
      .onConflictDoNothing({
        target: [attunementRequests.requesterId, attunementRequests.creatorId],
      })
      .returning({ id: attunementRequests.id });

    if (insertedReq[0]) {
      const [actor] = await db
        .select({ username: users.username })
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);
      await createNotification({
        userId: creatorId,
        type: "attunement_request",
        actorId: user.id,
        actorHandle: actor?.username,
        referenceId: insertedReq[0].id,
        referenceType: "attunement_request",
      }).catch(() => {});
    }

    return NextResponse.json({ status: "pending" });
  }

  const inserted = await db
    .insert(attunements)
    .values({ followerId: user.id, creatorId })
    .onConflictDoNothing({
      target: [attunements.followerId, attunements.creatorId],
    })
    .returning({ followerId: attunements.followerId });

  if (inserted.length === 0) {
    return NextResponse.json({ status: "attuned" });
  }

  await db
    .update(users)
    .set({ followerCount: sql`${users.followerCount} + 1` })
    .where(eq(users.id, creatorId));

  await db
    .update(users)
    .set({ followingCount: sql`${users.followingCount} + 1` })
    .where(eq(users.id, user.id));

  const [actor] = await db
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  await createNotification({
    userId: creatorId,
    type: "attunement_new",
    actorId: user.id,
    actorHandle: actor?.username,
  }).catch(() => {});

  return NextResponse.json({ status: "attuned" });
}

export async function DELETE(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { creatorId } = (await req.json()) as { creatorId: string };

  const [existing] = await db
    .select()
    .from(attunements)
    .where(
      and(eq(attunements.followerId, user.id), eq(attunements.creatorId, creatorId))
    )
    .limit(1);

  if (existing) {
    await db
      .delete(attunements)
      .where(
        and(eq(attunements.followerId, user.id), eq(attunements.creatorId, creatorId))
      );

    await db
      .update(users)
      .set({ followerCount: sql`GREATEST(0, ${users.followerCount} - 1)` })
      .where(eq(users.id, creatorId));

    await db
      .update(users)
      .set({ followingCount: sql`GREATEST(0, ${users.followingCount} - 1)` })
      .where(eq(users.id, user.id));
  }

  return NextResponse.json({ status: "unattuned" });
}
