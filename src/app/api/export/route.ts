import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  users,
  posts,
  drafts,
  soulLedger,
  coherenceScores,
  coherenceEvents,
  interactions,
  attunements,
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
