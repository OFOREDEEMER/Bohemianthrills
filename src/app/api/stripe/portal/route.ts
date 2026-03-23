import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getAppUrl, isStripeConfigured } from "@/lib/stripe/app-url";
import { getOrCreateStripeCustomer, getStripe } from "@/lib/stripe/server";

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

  const stripe = getStripe();
  const customerId = await getOrCreateStripeCustomer(user.id);
  const base = getAppUrl(req);

  const portal = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${base}/settings/billing`,
  });

  return NextResponse.json({ url: portal.url });
}
