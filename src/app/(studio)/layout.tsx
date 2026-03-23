import { getSession } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/notifications";
import { db } from "@/lib/db";
import { creatorWorkspaces, users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { Footer } from "@/components/layout/Footer";
import { StudioHeader } from "@/components/layout/StudioHeader";
import { StudioNav } from "@/components/studio/StudioNav";

export default async function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, session } = await getSession();
  const headerUser =
    user && session
      ? { username: user.username, displayName: user.displayName }
      : null;

  const unreadCount =
    user && session ? await getUnreadCount(user.id) : 0;

  let creatorType: string | null = null;
  let workspaces: Array<{ id: string; name: string; isActive: boolean }> = [];

  if (user && session) {
    const [u] = await db
      .select({ creatorType: users.creatorType })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);
    creatorType = u?.creatorType ?? null;

    workspaces = await db
      .select({
        id: creatorWorkspaces.id,
        name: creatorWorkspaces.name,
        isActive: creatorWorkspaces.isActive,
      })
      .from(creatorWorkspaces)
      .where(eq(creatorWorkspaces.userId, user.id))
      .orderBy(creatorWorkspaces.sortOrder);
  }

  return (
    <>
      <StudioHeader user={headerUser} unreadCount={unreadCount} />
      <div className="flex min-h-[calc(100vh-3.5rem)]">
        <StudioNav
          user={headerUser}
          creatorType={creatorType}
          workspaces={workspaces}
        />
        <main className="min-w-0 flex-1 pb-20 lg:pb-8">{children}</main>
      </div>
      <Footer />
    </>
  );
}
