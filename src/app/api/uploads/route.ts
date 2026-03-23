export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { createUploadUrl, getMediaType } from "@/lib/storage";
import { z } from "zod";

const uploadSchema = z.object({
  filename: z.string().min(1).max(200),
  mimeType: z.string(),
  sizeBytes: z.number().int().positive(),
});

export async function POST(req: NextRequest) {
  const { user } = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = uploadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { filename, mimeType, sizeBytes } = parsed.data;

  if (!getMediaType(mimeType)) {
    return NextResponse.json({ error: "File type not allowed" }, { status: 400 });
  }

  try {
    const { uploadUrl, objectKey } = await createUploadUrl({
      userId: user.id,
      filename,
      mimeType,
      sizeBytes,
    });
    return NextResponse.json({ uploadUrl, objectKey });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
