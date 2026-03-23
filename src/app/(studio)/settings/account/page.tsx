import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { AccountSettingsForm } from "@/components/settings/AccountSettingsForm";

export default async function AccountSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [account] = await db
    .select({ email: users.email, username: users.username, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-8 text-2xl text-[var(--color-text-primary)]">
        Account
      </h1>
      <AccountSettingsForm account={account} />
    </div>
  );
}
