import { createId } from "@paralleldrive/cuid2";
import { eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  creditPacks,
  subscriptionPlans,
  userCredits,
  users,
} from "@/lib/db/schema";

/**
 * Idempotent seed: plans, credit packs, backfill users.plan_id + user_credits.
 * Run after migrations (`npm run db:push` or migrate). Safe to run multiple times.
 */
export async function seedMonetization(): Promise<void> {
  await db
    .insert(subscriptionPlans)
    .values({
      id: createId(),
      slug: "free",
      name: "Free",
      description: "Get started with daily limits.",
      priceMonthlyCents: 0,
      currency: "USD",
      dailyPostLimit: 5,
      dailyAiUnitsLimit: 10,
      monthlyCreditGrant: 0,
      features: {},
      isActive: true,
      sortOrder: 0,
    })
    .onConflictDoNothing({ target: subscriptionPlans.slug });

  await db
    .insert(subscriptionPlans)
    .values({
      id: createId(),
      slug: "signal",
      name: "Signal",
      description: "Full platform access — unlimited signals, aligned with public pricing.",
      priceMonthlyCents: 2900,
      currency: "USD",
      dailyPostLimit: null,
      dailyAiUnitsLimit: null,
      monthlyCreditGrant: 0,
      features: { prioritySupport: false },
      isActive: true,
      sortOrder: 1,
    })
    .onConflictDoNothing({ target: subscriptionPlans.slug });

  await db
    .insert(creditPacks)
    .values({
      id: createId(),
      slug: "pack_500",
      name: "500 credits",
      credits: 500,
      priceCents: 999,
      currency: "USD",
      isActive: true,
      sortOrder: 0,
    })
    .onConflictDoNothing({ target: creditPacks.slug });

  const [free] = await db
    .select({ id: subscriptionPlans.id })
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.slug, "free"))
    .limit(1);

  if (!free) return;

  await db
    .update(users)
    .set({ planId: free.id })
    .where(isNull(users.planId));

  const allUsers = await db.select({ id: users.id }).from(users);
  for (const u of allUsers) {
    await db
      .insert(userCredits)
      .values({ userId: u.id, balance: 0 })
      .onConflictDoNothing({ target: userCredits.userId });
  }
}

/** For scripts: allow `await seedMonetization()` then exit. */
export async function runSeedMonetizationCli(): Promise<void> {
  await seedMonetization();
  // eslint-disable-next-line no-console
  console.log("Monetization seed complete.");
}
