import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getLedgerEntries } from "@/lib/soul-ledger";

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  const { user: sessionUser } = await getSession();
  const { userId } = params;

  const [targetUser] = await db
    .select({ ledgerVisible: users.ledgerVisible })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const isOwner = sessionUser?.id === userId;

  if (!isOwner) {
    if (targetUser.ledgerVisible === "private") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (targetUser.ledgerVisible === "attunement_only") {
      if (!sessionUser) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      // TODO Phase 7: check attunement relationship
    }
  }

  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "20", 10), 50);
  const offset = parseInt(url.searchParams.get("offset") ?? "0", 10);
  const milestonesOnly = url.searchParams.get("milestones") === "true";

  const entries = await getLedgerEntries({
    userId,
    limit,
    offset,
    milestonesOnly,
  });

  return NextResponse.json({ entries });
}
