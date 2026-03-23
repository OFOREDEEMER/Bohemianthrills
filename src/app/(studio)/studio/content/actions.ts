"use server";

import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function archivePost(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const postId = String(formData.get("postId") ?? "");
  if (!postId) return;

  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.authorId, user.id)))
    .limit(1);

  if (!post) return;

  await db
    .update(posts)
    .set({ status: "archived" })
    .where(eq(posts.id, postId));

  revalidatePath("/studio/content");
  revalidatePath(`/studio/content/${postId}`);
  revalidatePath("/signal");
  revalidatePath(`/${user.username}`);
}

export async function deletePost(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const postId = String(formData.get("postId") ?? "");
  if (!postId) return;

  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId, status: posts.status })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.authorId, user.id)))
    .limit(1);

  if (!post) return;

  if (post.status !== "archived") return;

  await db
    .update(posts)
    .set({ status: "deleted", deletedAt: new Date() })
    .where(eq(posts.id, postId));

  revalidatePath("/studio/content");
  revalidatePath("/signal");
  revalidatePath(`/${user.username}`);
  redirect("/studio/content");
}
