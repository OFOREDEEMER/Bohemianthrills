import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getDrafts, upsertDraft } from "@/lib/drafts";
import { z } from "zod";

const autosaveSchema = z.object({
  draftId: z.string().optional(),
  content: z.string(),
  contentMode: z.enum(["HUMAN", "CO_CREATION", "AI"]).default("HUMAN"),
  visibility: z.enum(["PUBLIC", "INTIMATE", "RITUAL"]).default("PUBLIC"),
  title: z.string().optional(),
  scheduledFor: z.string().optional(),
});

export async function GET() {
  const { user } = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userDrafts = await getDrafts(user.id);
  return NextResponse.json({ drafts: userDrafts });
}

export async function POST(req: NextRequest) {
  const { user } = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = autosaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { draftId, content, contentMode, visibility, title, scheduledFor } =
    parsed.data;

  const draft = await upsertDraft({
    draftId,
    authorId: user.id,
    content,
    contentMode,
    visibility,
    title,
    scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
  });

  if (!draft) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  return NextResponse.json({ draft });
}
