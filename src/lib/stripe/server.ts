import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

const globalForStripe = globalThis as unknown as { stripe?: Stripe };

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set");
  }
  if (!globalForStripe.stripe) {
    globalForStripe.stripe = new Stripe(key, {
      typescript: true,
    });
  }
  return globalForStripe.stripe;
}

/**
 * Returns Stripe Customer id for this user, creating and persisting one if missing.
 */
export async function getOrCreateStripeCustomer(userId: string): Promise<string> {
  const stripe = getStripe();

  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      stripeCustomerId: users.stripeCustomerId,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!row) {
    throw new Error("User not found");
  }

  if (row.stripeCustomerId) {
    return row.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    email: row.email,
    name: row.displayName,
    metadata: { userId: row.id },
  });

  await db
    .update(users)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(users.id, userId));

  return customer.id;
}
