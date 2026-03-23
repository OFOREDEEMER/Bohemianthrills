import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getAppUrl, isStripeConfigured } from "@/lib/stripe/app-url";
import { getOrCreateStripeCustomer, getStripe } from "@/lib/stripe/server";
import { db } from "@/lib/db";
import { creditPacks } from "@/lib/db/schema";

const bodySchema = z.object({
  packSlug: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Stripe is not configured" },
      { status: 503 }
    );
  }

  const { user, session } = await getSession();
  if (!user || !session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const [pack] = await db
    .select()
    .from(creditPacks)
    .where(eq(creditPacks.slug, parsed.data.packSlug))
    .limit(1);

  if (!pack?.stripePriceId) {
    return NextResponse.json(
      {
        error:
          "Credit pack has no Stripe price configured. Add credit_packs.stripe_price_id in the database.",
      },
      { status: 400 }
    );
  }

  const stripe = getStripe();
  const customerId = await getOrCreateStripeCustomer(user.id);
  const base = getAppUrl(req);

  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    customer: customerId,
    line_items: [{ price: pack.stripePriceId, quantity: 1 }],
    success_url: `${base}/settings/billing?checkout=success`,
    cancel_url: `${base}/settings/billing?checkout=canceled`,
    metadata: {
      userId: user.id,
      packSlug: pack.slug,
      kind: "credit_pack",
    },
  });

  if (!checkout.url) {
    return NextResponse.json(
      { error: "Could not create checkout session" },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: checkout.url });
}
