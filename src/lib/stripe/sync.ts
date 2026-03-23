import { createId } from "@paralleldrive/cuid2";
import { eq, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe/server";
import {
  creditPacks,
  subscriptionPlans,
  userCredits,
  userSubscriptions,
  users,
} from "@/lib/db/schema";
import { getFreePlan } from "@/lib/usage-limits";

/** Drizzle `db` or transaction callback argument — both support `.insert`/`.update`/`.select`. */
type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbExecutor = typeof db | DbTransaction;

const PAID_STATUSES = new Set([
  "active",
  "trialing",
  "past_due",
]);

function mapStripeSubscriptionStatus(
  status: Stripe.Subscription.Status
): string {
  return status;
}

/**
 * Apply Stripe Subscription to `user_subscriptions` and `users.plan_id`.
 */
export async function applySubscriptionFromStripe(
  sub: Stripe.Subscription,
  dbx: DbExecutor = db
): Promise<void> {
  const stripe = getStripe();

  const priceId = sub.items.data[0]?.price?.id;
  if (!priceId) {
    console.error("[stripe/sync] subscription missing price on items", sub.id);
    return;
  }

  const [planRow] = await dbx
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.stripePriceId, priceId))
    .limit(1);

  if (!planRow) {
    console.error(
      "[stripe/sync] no subscription_plans row for stripe_price_id",
      priceId
    );
    return;
  }

  const customerId =
    typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
  if (!customerId) {
    console.error("[stripe/sync] subscription missing customer", sub.id);
    return;
  }

  let userId: string | undefined;

  const [byCustomer] = await dbx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.stripeCustomerId, customerId))
    .limit(1);

  if (byCustomer) {
    userId = byCustomer.id;
  }

  if (!userId && sub.metadata?.userId) {
    userId = sub.metadata.userId;
  }

  if (!userId) {
    const cust = await stripe.customers.retrieve(customerId);
    if (!cust.deleted && cust.metadata?.userId) {
      userId = cust.metadata.userId;
    }
  }

  if (!userId) {
    console.error(
      "[stripe/sync] could not resolve user for subscription",
      sub.id,
      customerId
    );
    return;
  }

  const status = mapStripeSubscriptionStatus(sub.status);
  const periodStart = new Date(sub.current_period_start * 1000);
  const periodEnd = new Date(sub.current_period_end * 1000);

  const [existing] = await db
    .select({ id: userSubscriptions.id })
    .from(userSubscriptions)
    .where(eq(userSubscriptions.stripeSubscriptionId, sub.id))
    .limit(1);

  const baseValues = {
    userId,
    planId: planRow.id,
    status,
    currentPeriodStart: periodStart,
    currentPeriodEnd: periodEnd,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    stripeSubscriptionId: sub.id,
    stripePriceId: priceId,
    updatedAt: new Date(),
  };

  if (existing) {
    await dbx
      .update(userSubscriptions)
      .set(baseValues)
      .where(eq(userSubscriptions.id, existing.id));
  } else {
    await dbx.insert(userSubscriptions).values({
      id: createId(),
      ...baseValues,
    });
  }

  const freePlan = await getFreePlan();

  if (PAID_STATUSES.has(status)) {
    await dbx
      .update(users)
      .set({ planId: planRow.id, updatedAt: new Date() })
      .where(eq(users.id, userId));
  } else {
    await dbx
      .update(users)
      .set({
        planId: freePlan?.id ?? null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }
}

/**
 * Grant credits after a one-time Checkout Session completes (mode=payment).
 */
export async function grantCreditsFromCheckout(
  session: Stripe.Checkout.Session,
  dbx: DbExecutor = db
): Promise<void> {
  if (session.metadata?.kind !== "credit_pack") {
    return;
  }

  const userId = session.metadata.userId;
  const packSlug = session.metadata.packSlug;
  if (!userId || !packSlug) {
    console.error(
      "[stripe/sync] credit_pack checkout missing metadata",
      session.id
    );
    return;
  }

  const [pack] = await dbx
    .select()
    .from(creditPacks)
    .where(eq(creditPacks.slug, packSlug))
    .limit(1);

  if (!pack) {
    console.error("[stripe/sync] unknown credit pack slug", packSlug);
    return;
  }

  await dbx
    .insert(userCredits)
    .values({ userId, balance: 0 })
    .onConflictDoNothing({ target: userCredits.userId });

  await dbx
    .update(userCredits)
    .set({
      balance: sql`${userCredits.balance} + ${pack.credits}`,
      updatedAt: new Date(),
    })
    .where(eq(userCredits.userId, userId));
}
