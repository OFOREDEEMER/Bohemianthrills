import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { coherenceEvents } from "@/lib/db/schema";

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  const { user: sessionUser } = await getSession();
  if (!sessionUser || sessionUser.id !== params.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "50", 10), 100);
  const offset = parseInt(url.searchParams.get("offset") ?? "0", 10);

  const events = await db
    .select()
    .from(coherenceEvents)
    .where(eq(coherenceEvents.userId, params.userId))
    .orderBy(desc(coherenceEvents.occurredAt))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ events });
}
