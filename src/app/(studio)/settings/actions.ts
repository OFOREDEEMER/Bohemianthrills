"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const profileSchema = z.object({
  displayName: z.string().min(1).max(80),
  bio: z.string().max(300).optional(),
  avatarUrl: z.union([z.string().url(), z.literal("")]).optional(),
  bannerUrl: z.union([z.string().url(), z.literal("")]).optional(),
  attunementMode: z.enum(["open", "approval", "closed"]),
  scoreVisible: z.boolean(),
  ledgerVisible: z.enum(["public", "attunement_only", "private"]),
});

export async function updateProfile(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const bioRaw = String(formData.get("bio") ?? "").trim();
  const avatarRaw = String(formData.get("avatarUrl") ?? "").trim();
  const bannerRaw = String(formData.get("bannerUrl") ?? "").trim();

  const parsed = profileSchema.safeParse({
    displayName: String(formData.get("displayName") ?? ""),
    bio: bioRaw === "" ? undefined : bioRaw,
    avatarUrl: avatarRaw === "" ? "" : avatarRaw,
    bannerUrl: bannerRaw === "" ? "" : bannerRaw,
    attunementMode: String(formData.get("attunementMode") ?? "open"),
    scoreVisible: formData.get("scoreVisible") === "on",
    ledgerVisible: String(formData.get("ledgerVisible") ?? "public"),
  });

  if (!parsed.success) return;

  await db
    .update(users)
    .set({
      displayName: parsed.data.displayName,
      bio: parsed.data.bio ?? null,
      avatarUrl: parsed.data.avatarUrl || null,
      bannerUrl: parsed.data.bannerUrl || null,
      attunementMode: parsed.data.attunementMode,
      scoreVisible: parsed.data.scoreVisible,
      ledgerVisible: parsed.data.ledgerVisible,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));

  revalidatePath(`/${user.username}`);
  revalidatePath("/settings/profile");
}
