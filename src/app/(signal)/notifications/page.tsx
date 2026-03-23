import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { and, asc, desc, eq, gt, isNull, or } from "drizzle-orm";
import { NotificationsList } from "@/components/notifications/NotificationsList";

function notExpired() {
  return or(
    isNull(notifications.expiresAt),
    gt(notifications.expiresAt, new Date())
  );
}

export default async function NotificationsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const items = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, user.id), notExpired()))
    .orderBy(asc(notifications.priority), desc(notifications.createdAt))
    .limit(60);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          Notifications
        </h1>
      </div>
      <NotificationsList initialItems={items} userId={user.id} />
    </div>
  );
}
