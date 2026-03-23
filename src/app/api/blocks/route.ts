import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { attunements, blocks } from "@/lib/db/schema";
import { and, eq, or } from "drizzle-orm";
import { scoreBlockReceived } from "@/lib/coherence";

export async function POST(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { targetUserId } = (await req.json()) as { targetUserId: string };
  if (!targetUserId || targetUserId === user.id) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }

  await db
    .insert(blocks)
    .values({ blockerId: user.id, blockedId: targetUserId })
    .onConflictDoNothing({ target: [blocks.blockerId, blocks.blockedId] });

  await db.delete(attunements).where(
    or(
      and(eq(attunements.followerId, user.id), eq(attunements.creatorId, targetUserId)),
      and(eq(attunements.followerId, targetUserId), eq(attunements.creatorId, user.id))
    )
  );

  await scoreBlockReceived({ userId: targetUserId }).catch(() => {});

  return NextResponse.json({ blocked: true });
}

export async function DELETE(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { targetUserId } = (await req.json()) as { targetUserId: string };

  await db.delete(blocks).where(
    and(eq(blocks.blockerId, user.id), eq(blocks.blockedId, targetUserId))
  );

  return NextResponse.json({ unblocked: true });
}
