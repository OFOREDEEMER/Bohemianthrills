import { getSession } from "@/lib/auth/session";
import { HomePage } from "@/components/home/HomePage";

export default async function Page() {
  const { user, session } = await getSession();
  const viewerId = user && session ? user.id : null;
  return <HomePage viewerId={viewerId} />;
}
