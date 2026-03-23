import { NextResponse } from "next/server";
import type { Signal } from "@/types/current";

export const dynamic = "force-dynamic";

/**
 * Accept batched signals from CurrentProvider.
 * Phase 2: persistence. v1 returns 200.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const signals: Signal[] = Array.isArray(body.signals) ? body.signals : [];
    return NextResponse.json({ ok: true, received: signals.length });
  } catch {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  }
}
