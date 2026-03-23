import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attunements, attunementRequests, users } from "@/lib/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { createNotification } from "@/lib/notifications";

export async function GET(_req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pending = await db
    .select({
      id: attunementRequests.id,
      requesterId: attunementRequests.requesterId,
      createdAt: attunementRequests.requestedAt,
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

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { requestId, action } = (await req.json()) as {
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

  if (!request) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (action === "approve") {
    await db
      .insert(attunements)
      .values({ followerId: request.requesterId, creatorId: user.id })
      .onConflictDoNothing({
        target: [attunements.followerId, attunements.creatorId],
      });

    await db
      .update(users)
      .set({ followerCount: sql`${users.followerCount} + 1` })
      .where(eq(users.id, user.id));

    await db
      .update(users)
      .set({ followingCount: sql`${users.followingCount} + 1` })
      .where(eq(users.id, request.requesterId));

    await createNotification({
      userId: request.requesterId,
      type: "attunement_approved",
      actorId: user.id,
      actorHandle: user.username,
    }).catch(() => {});
  }

  await db
    .update(attunementRequests)
    .set({ status: action === "approve" ? "approved" : "declined" })
    .where(eq(attunementRequests.id, requestId));

  return NextResponse.json({
    status: action === "approve" ? "approved" : "declined",
  });
}
