import { getSession } from "@/lib/auth/session";
import { Footer } from "@/components/layout/Footer";
import { MarketingHeader } from "@/components/layout/MarketingHeader";

export default async function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, session } = await getSession();
  const headerUser =
    user && session
      ? { username: user.username, displayName: user.displayName }
      : null;

  return (
    <>
      <MarketingHeader user={headerUser} />
      <main className="min-h-[calc(100vh-3.5rem)] pb-8">{children}</main>
      <Footer />
    </>
  );
}
