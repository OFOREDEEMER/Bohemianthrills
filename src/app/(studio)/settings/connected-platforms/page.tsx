import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { connectedPlatforms } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ConnectedPlatformsList } from "@/components/settings/ConnectedPlatformsList";

export default async function ConnectedPlatformsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const platforms = await db
    .select()
    .from(connectedPlatforms)
    .where(eq(connectedPlatforms.userId, user.id));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-2 text-2xl text-[var(--color-text-primary)]">
        Connected platforms
      </h1>
      <p className="mb-8 text-sm text-[var(--color-text-tertiary)]">
        Connect external accounts to activate Cross-Platform Alignment in your Coherence Score.
      </p>
      <ConnectedPlatformsList platforms={platforms} />
    </div>
  );
}
