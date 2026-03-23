"use server";

import { getSession } from "@/lib/auth/session";
import { lucia } from "@/lib/auth/lucia";
import { db } from "@/lib/db";
import { users, sessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";

export async function changeEmail(formData: FormData): Promise<{ error: string } | void> {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const newEmail = String(formData.get("newEmail") ?? "");
  const currentPassword = String(formData.get("currentPassword") ?? "");

  if (!z.string().email().safeParse(newEmail).success) {
    return { error: "Invalid email address." };
  }

  const [account] = await db
    .select({ hashedPassword: users.hashedPassword })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account) redirect("/sign-in");

  const valid = await bcrypt.compare(currentPassword, account.hashedPassword);
  if (!valid) return { error: "Current password is incorrect." };

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, newEmail.toLowerCase()))
    .limit(1);

  if (existing && existing.id !== user.id) {
    return { error: "That email address is already in use." };
  }

  await db
    .update(users)
    .set({ email: newEmail.toLowerCase(), updatedAt: new Date() })
    .where(eq(users.id, user.id));

  revalidatePath("/settings/account");
}

export async function changePassword(formData: FormData): Promise<{ error: string } | void> {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");

  if (newPassword.length < 8) return { error: "New password must be at least 8 characters." };

  const [account] = await db
    .select({ hashedPassword: users.hashedPassword })
    .from(users)
    .where(eq(users.id, user.id))
    .limit(1);

  if (!account) redirect("/sign-in");

  const valid = await bcrypt.compare(currentPassword, account.hashedPassword);
  if (!valid) return { error: "Current password is incorrect." };

  const newHash = await bcrypt.hash(newPassword, 12);
  await db
    .update(users)
    .set({ hashedPassword: newHash, updatedAt: new Date() })
    .where(eq(users.id, user.id));
}

export async function deleteAccount(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const handle = String(formData.get("handle") ?? "");
  if (handle !== user.username) return;

  await db.delete(sessions).where(eq(sessions.userId, user.id));

  const cookieStore = await cookies();
  const blank = lucia.createBlankSessionCookie();
  cookieStore.set(blank.name, blank.value, blank.attributes);

  await db.delete(users).where(eq(users.id, user.id));

  redirect("/");
}
