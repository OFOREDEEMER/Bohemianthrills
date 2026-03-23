import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getAppUrl, isStripeConfigured } from "@/lib/stripe/app-url";
import { getOrCreateStripeCustomer, getStripe } from "@/lib/stripe/server";
import { db } from "@/lib/db";
import { subscriptionPlans } from "@/lib/db/schema";

const bodySchema = z.object({
  planSlug: z.string().min(1).optional(),
  stripePriceId: z.string().min(1).optional(),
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

  const { planSlug, stripePriceId } = parsed.data;
  if (!planSlug && !stripePriceId) {
    return NextResponse.json(
      { error: "Provide planSlug or stripePriceId" },
      { status: 400 }
    );
  }

  let plan:
    | {
        id: string;
        slug: string;
        stripePriceId: string | null;
      }
    | undefined;

  if (stripePriceId) {
    const [row] = await db
      .select({
        id: subscriptionPlans.id,
        slug: subscriptionPlans.slug,
        stripePriceId: subscriptionPlans.stripePriceId,
      })
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.stripePriceId, stripePriceId))
      .limit(1);
    plan = row;
  } else if (planSlug) {
    const [row] = await db
      .select({
        id: subscriptionPlans.id,
        slug: subscriptionPlans.slug,
        stripePriceId: subscriptionPlans.stripePriceId,
      })
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.slug, planSlug))
      .limit(1);
    plan = row;
  }

  if (!plan?.stripePriceId) {
    return NextResponse.json(
      {
        error:
          "Plan has no Stripe price configured. Add subscription_plans.stripe_price_id in the database.",
      },
      { status: 400 }
    );
  }

  const stripe = getStripe();
  const customerId = await getOrCreateStripeCustomer(user.id);
  const base = getAppUrl(req);

  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    success_url: `${base}/settings/billing?checkout=success`,
    cancel_url: `${base}/settings/billing?checkout=canceled`,
    metadata: {
      userId: user.id,
      planSlug: plan.slug,
      kind: "subscription",
    },
    subscription_data: {
      metadata: {
        userId: user.id,
        planSlug: plan.slug,
      },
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
