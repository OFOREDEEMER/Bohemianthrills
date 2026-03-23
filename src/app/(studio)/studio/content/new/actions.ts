"use server";

import { createId } from "@paralleldrive/cuid2";
import { eq, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts, users } from "@/lib/db/schema";
import { checkDailyLimit, incrementDailyUsage } from "@/lib/usage-limits";
import { USAGE_METRICS } from "@/lib/usage-metrics";
import { deleteDraft } from "@/lib/drafts";
import { sanitizePostHtml } from "@/lib/sanitize-html";
import { hashContent, stampContentPublished } from "@/lib/soul-ledger";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const publishSchema = z.object({
  content: z.string().min(1),
  contentMode: z.enum(["HUMAN", "CO_CREATION", "AI"]),
  visibility: z.enum(["PUBLIC", "INTIMATE", "RITUAL"]),
  draftId: z.string().optional(),
  mediaKeys: z.string().optional(),
  mediaType: z.enum(["none", "image", "video", "audio"]).optional(),
  scheduledFor: z.string().optional(),
  projectTitle: z.string().max(200).optional(),
  projectTechStack: z.string().optional(),
  projectRepoUrl: z.string().url().optional().or(z.literal("")),
  projectDemoUrl: z.string().url().optional().or(z.literal("")),
});

function plainTextLen(html: string): number {
  return html.replace(/<[^>]*>/g, "").length;
}

export async function publishSignal(formData: FormData) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const html = String(formData.get("content") ?? "");

  if (plainTextLen(html) > 10_000) {
    redirect("/studio/content/new?error=length");
  }

  const parsed = publishSchema.safeParse({
    content: html,
    contentMode: String(formData.get("contentMode") ?? "HUMAN"),
    visibility: String(formData.get("visibility") ?? "PUBLIC"),
    draftId: formData.get("draftId")?.toString() || undefined,
    mediaKeys: formData.get("mediaKeys")?.toString() || undefined,
    mediaType: formData.get("mediaType")?.toString() || undefined,
    scheduledFor: formData.get("scheduledFor")?.toString() || undefined,
    projectTitle: formData.get("projectTitle")?.toString() || undefined,
    projectTechStack: formData.get("projectTechStack")?.toString() || undefined,
    projectRepoUrl: formData.get("projectRepoUrl")?.toString() || undefined,
    projectDemoUrl: formData.get("projectDemoUrl")?.toString() || undefined,
  });

  if (!parsed.success) redirect("/studio/content/new?error=invalid");

  const clean = sanitizePostHtml(parsed.data.content);
  if (plainTextLen(clean) === 0) redirect("/studio/content/new?error=empty");

  let mediaKeys: string[] = [];
  if (parsed.data.mediaKeys) {
    try {
      mediaKeys = JSON.parse(parsed.data.mediaKeys) as string[];
    } catch {
      redirect("/studio/content/new?error=invalid");
    }
  }

  const scheduledFor = parsed.data.scheduledFor
    ? new Date(parsed.data.scheduledFor)
    : null;

  const postId = createId();
  const status = scheduledFor ? ("scheduled" as const) : ("published" as const);
  const publishedAt = scheduledFor ?? new Date();

  const mediaType =
    (parsed.data.mediaType as "none" | "image" | "video" | "audio") ?? "none";

  if (status === "published") {
    const { allowed } = await checkDailyLimit(user.id, USAGE_METRICS.POST_PUBLISH);
    if (!allowed) {
      redirect("/studio/content/new?error=limit");
    }
  }

  await db.insert(posts).values({
    id: postId,
    authorId: user.id,
    content: clean,
    contentMode: parsed.data.contentMode,
    visibility: parsed.data.visibility,
    status,
    mediaKeys,
    mediaType,
    scheduledFor,
    publishedAt,
  });

  await stampContentPublished({
    userId: user.id,
    postId,
    content: clean,
  });

  await db
    .update(posts)
    .set({ contentHash: hashContent(clean) })
    .where(eq(posts.id, postId));

  if (parsed.data.draftId) {
    await deleteDraft(parsed.data.draftId, user.id);
  }

  await db
    .update(users)
    .set({
      postCount: sql`${users.postCount} + 1`,
      lastActiveAt: new Date(),
    })
    .where(eq(users.id, user.id));

  if (status === "published") {
    await incrementDailyUsage(user.id, USAGE_METRICS.POST_PUBLISH, 1);
  }

  revalidatePath("/signal");
  redirect("/signal");
}
