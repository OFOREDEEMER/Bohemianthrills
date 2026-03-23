import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ProfileSettingsForm } from "@/components/settings/ProfileSettingsForm";

export default async function ProfileSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [profile] = await db
    .select({
      username: users.username,
      displayName: users.displayName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
      socialLinks: users.socialLinks,
      attunementMode: users.attunementMode,
      scoreVisible: users.scoreVisible,
      ledgerVisible: users.ledgerVisible,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!profile) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Profile settings
      </h1>
      <ProfileSettingsForm profile={profile} />
    </div>
  );
}
