"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { connectedPlatforms } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function disconnectPlatform(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const platformId = String(formData.get("platformId") ?? "");
  if (!platformId) return;

  await db
    .delete(connectedPlatforms)
    .where(
      and(eq(connectedPlatforms.id, platformId), eq(connectedPlatforms.userId, user.id))
    );

  revalidatePath("/settings/connected-platforms");
}
