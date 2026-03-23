import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function ProfilePage() {
  const { user, session } = await getSession();
  if (!user || !session) {
    redirect("/sign-in");
  }
  redirect(`/${user.username}`);
}
