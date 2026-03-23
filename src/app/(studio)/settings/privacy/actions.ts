"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function updatePrivacySettings(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  await db
    .update(users)
    .set({
      contentProtectionEnabled: formData.get("contentProtectionEnabled") === "on",
      fospaAttributionName: String(formData.get("fospaAttributionName") ?? "").trim() || null,
      isPublic: formData.get("isPublic") === "on",
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath("/settings/privacy");
}
