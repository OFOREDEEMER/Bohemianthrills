import { createId } from "@paralleldrive/cuid2";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { drafts } from "@/lib/db/schema";

export async function upsertDraft({
  draftId,
  authorId,
  content,
  contentMode,
  visibility,
  title,
  scheduledFor,
}: {
  draftId?: string;
  authorId: string;
  content: string;
  contentMode: "HUMAN" | "CO_CREATION" | "AI";
  visibility: "PUBLIC" | "INTIMATE" | "RITUAL";
  title?: string;
  scheduledFor?: Date;
}) {
  if (draftId) {
    const updated = await db
      .update(drafts)
      .set({
        content,
        contentMode,
        visibility,
        title: title ?? null,
        scheduledFor: scheduledFor ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(drafts.id, draftId), eq(drafts.authorId, authorId)))
      .returning();
    return updated[0];
  }

  const inserted = await db
    .insert(drafts)
    .values({
      id: createId(),
      authorId,
      content,
      contentMode,
      visibility,
      title: title ?? null,
      scheduledFor: scheduledFor ?? null,
    })
    .returning();
  return inserted[0];
}

export async function getDrafts(authorId: string) {
  return db
    .select()
    .from(drafts)
    .where(eq(drafts.authorId, authorId))
    .orderBy(desc(drafts.updatedAt));
}

export async function getDraft(draftId: string, authorId: string) {
  const rows = await db
    .select()
    .from(drafts)
    .where(eq(drafts.id, draftId))
    .limit(1);
  const draft = rows[0];
  if (!draft || draft.authorId !== authorId) return null;
  return draft;
}

export async function deleteDraft(draftId: string, authorId: string) {
  const draft = await getDraft(draftId, authorId);
  if (!draft) return;
  await db.delete(drafts).where(eq(drafts.id, draftId));
}
