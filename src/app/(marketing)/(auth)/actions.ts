"use server";

import { lucia } from "@/lib/auth/lucia";
import { db } from "@/lib/db";
import { subscriptionPlans, userCredits, users } from "@/lib/db/schema";
import { initializeCoherenceScore } from "@/lib/coherence";
import { stampAccountCreated } from "@/lib/soul-ledger";
import { createId } from "@paralleldrive/cuid2";
import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

/** Routes and system handles — cannot be registered as usernames */
const RESERVED_USERNAMES = new Set([
  "feed",
  "compose",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "sign_out",
  "sign-out",
  "api",
  "settings",
  "explore",
  "about",
  "contact",
  "terms",
  "privacy",
  "login",
  "social",
  "light",
  "centra",
  "vault",
  "relics",
  "communities",
  "password-reset",
  "pricing",
  "admin",
  "static",
  "public",
  "new",
  "edit",
]);

const signUpSchema = z
  .object({
    displayName: z.string().min(1).max(80),
    username: z
      .string()
      .min(2)
      .max(30)
      .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, underscores only"),
    email: z.string().email(),
    password: z.string().min(8),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type SignUpState = { error?: string; fieldErrors?: Record<string, string> };

export async function signUp(
  _prev: SignUpState,
  formData: FormData
): Promise<SignUpState> {
  const raw = {
    displayName: formData.get("displayName"),
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };
  const parsed = signUpSchema.safeParse({
    displayName: String(raw.displayName ?? ""),
    username: String(raw.username ?? "").trim(),
    email: String(raw.email ?? "").trim().toLowerCase(),
    password: String(raw.password ?? ""),
    confirmPassword: String(raw.confirmPassword ?? ""),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (typeof k === "string") fieldErrors[k] = issue.message;
    }
    return { fieldErrors };
  }
  const data = parsed.data;
  const usernameNorm = data.username.toLowerCase();
  if (RESERVED_USERNAMES.has(usernameNorm)) {
    return { fieldErrors: { username: "This handle is reserved." } };
  }
  const hashed = await bcrypt.hash(data.password, 10);
  const id = createId();

  const [freePlan] = await db
    .select({ id: subscriptionPlans.id })
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.slug, "free"))
    .limit(1);

  try {
    await db.insert(users).values({
      id,
      username: usernameNorm,
      displayName: data.displayName.trim(),
      email: data.email,
      hashedPassword: hashed,
      bio: null,
      avatarUrl: null,
      planId: freePlan?.id ?? null,
    });
  } catch {
    return { error: "Username or email already taken." };
  }
  try {
    await db.insert(userCredits).values({ userId: id, balance: 0 });
  } catch {
    /* best-effort */
  }
  try {
    await stampAccountCreated({ userId: id });
  } catch {
    /* Soul Ledger stamp is best-effort; user account already exists */
  }
  try {
    await initializeCoherenceScore(id);
  } catch {
    /* Coherence row is best-effort */
  }
  const session = await lucia.createSession(id, {});
  const sessionCookie = lucia.createSessionCookie(session.id);
  const cookieStore = await cookies();
  cookieStore.set(
    sessionCookie.name,
    sessionCookie.value,
    sessionCookie.attributes
  );
  redirect("/signal");
}

const signInSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1),
});

export async function signIn(
  _prev: SignUpState,
  formData: FormData
): Promise<SignUpState> {
  const parsed = signInSchema.safeParse({
    identifier: String(formData.get("identifier") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { error: "Invalid input." };
  }
  const { identifier, password } = parsed.data;
  const lower = identifier.toLowerCase();
  const rows = await db
    .select()
    .from(users)
    .where(
      or(eq(users.email, lower), eq(users.username, lower.replace(/^@/, "")))
    )
    .limit(1);
  const user = rows[0];
  if (!user) {
    return { error: "Invalid email or password." };
  }
  const ok = await bcrypt.compare(password, user.hashedPassword);
  if (!ok) {
    return { error: "Invalid email or password." };
  }
  const session = await lucia.createSession(user.id, {});
  const sessionCookie = lucia.createSessionCookie(session.id);
  const cookieStore = await cookies();
  cookieStore.set(
    sessionCookie.name,
    sessionCookie.value,
    sessionCookie.attributes
  );
  redirect("/signal");
}
