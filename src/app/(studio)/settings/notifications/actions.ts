"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { notificationPreferences } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updateNotificationPreferences(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const emailEnabled = formData.get("emailEnabled") === "on";
  const emailFrequency = String(formData.get("emailFrequency") ?? "weekly") as
    | "instant"
    | "daily"
    | "weekly";

  await db
    .update(notificationPreferences)
    .set({ emailEnabled, emailFrequency, updatedAt: new Date() })
    .where(eq(notificationPreferences.userId, user.id));

  revalidatePath("/settings/notifications");
}
