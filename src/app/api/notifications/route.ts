import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { and, asc, desc, eq, gt, isNull, or } from "drizzle-orm";

function notExpired() {
  return or(
    isNull(notifications.expiresAt),
    gt(notifications.expiresAt, new Date())
  );
}

export async function GET(req: NextRequest) {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "30", 10), 100);
  const offset = parseInt(url.searchParams.get("offset") ?? "0", 10);

  const items = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), notExpired()))
    .orderBy(asc(notifications.priority), desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({ notifications: items });
}
