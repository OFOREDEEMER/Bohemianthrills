import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { PrivacySettingsForm } from "@/components/settings/PrivacySettingsForm";

export default async function PrivacySettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [privacy] = await db
    .select({
      contentProtectionEnabled: users.contentProtectionEnabled,
      fospaAttributionName: users.fospaAttributionName,
      isPublic: users.isPublic,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!privacy) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-8 text-2xl text-[var(--color-text-primary)]">Privacy</h1>
      <PrivacySettingsForm privacy={privacy} />
    </div>
  );
}
