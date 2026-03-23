import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notificationPreferences } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NotificationPreferencesForm } from "@/components/settings/NotificationPreferencesForm";

export default async function NotificationSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  let [prefs] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, user.id))
    .limit(1);

  if (!prefs) {
    await db.insert(notificationPreferences).values({ userId: user.id });
    [prefs] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, user.id))
      .limit(1);
  }

  if (!prefs) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Notification settings
      </h1>
      <NotificationPreferencesForm prefs={prefs} />
    </div>
  );
}
