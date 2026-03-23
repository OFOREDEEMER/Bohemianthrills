import { getSession } from "@/lib/auth/session";
import { getUnreadCount } from "@/lib/notifications";
import { Footer } from "@/components/layout/Footer";
import { MobileNav } from "@/components/layout/MobileNav";
import { SignalHeader } from "@/components/layout/SignalHeader";

export default async function SignalLayout({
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

  return (
    <>
      <SignalHeader user={headerUser} unreadCount={unreadCount} />
      <div className="flex min-h-[calc(100vh-3.5rem)]">
        <main className="flex-1 pb-20 lg:pb-8">{children}</main>
      </div>
      <Footer />
      <MobileNav user={headerUser} />
    </>
  );
}
