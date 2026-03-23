import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/notifications";

export async function GET() {
  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ count: 0 });
  }
  const count = await getUnreadCount(user.id);
  return NextResponse.json({ count });
}
