import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  dailyUsage,
  subscriptionPlans,
  userCredits,
  userSubscriptions,
  users,
} from "@/lib/db/schema";
import type { SubscriptionPlan } from "@/lib/db/schema";
import type { UsageMetric } from "@/lib/usage-metrics";

/** UTC calendar date for `daily_usage.usage_date` */
export function utcTodayDate(): Date {
  const d = new Date();
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  );
}

export async function getFreePlan(): Promise<SubscriptionPlan | null> {
  const [row] = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.slug, "free"))
    .limit(1);
  return row ?? null;
}

/**
 * Active subscription wins; else users.plan_id; else free plan row.
 */
export async function getEffectivePlanForUser(
  userId: string
): Promise<SubscriptionPlan | null> {
  const [sub] = await db
    .select({ planId: userSubscriptions.planId })
    .from(userSubscriptions)
    .where(
      and(
        eq(userSubscriptions.userId, userId),
        inArray(userSubscriptions.status, ["active", "trialing", "past_due"])
      )
    )
    .orderBy(desc(userSubscriptions.createdAt))
    .limit(1);

  if (sub?.planId) {
    const [p] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, sub.planId))
      .limit(1);
    if (p) return p;
  }

  const [u] = await db
    .select({ planId: users.planId })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (u?.planId) {
    const [p] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, u.planId))
      .limit(1);
    if (p) return p;
  }

  return getFreePlan();
}

function limitForMetric(
  plan: SubscriptionPlan,
  metric: UsageMetric
): number | null {
  if (metric === "post_publish") return plan.dailyPostLimit;
  if (metric === "ai_completion") return plan.dailyAiUnitsLimit;
  return null;
}

export async function checkDailyLimit(
  userId: string,
  metric: UsageMetric
): Promise<{ allowed: boolean; remaining: number | null; limit: number | null }> {
  const plan = await getEffectivePlanForUser(userId);
  if (!plan) {
    return { allowed: true, remaining: null, limit: null };
  }
  const limit = limitForMetric(plan, metric);
  if (limit === null) {
    return { allowed: true, remaining: null, limit: null };
  }

  const today = utcTodayDate();
  const [row] = await db
    .select({ count: dailyUsage.count })
    .from(dailyUsage)
    .where(
      and(
        eq(dailyUsage.userId, userId),
        eq(dailyUsage.usageDate, today),
        eq(dailyUsage.metric, metric)
      )
    )
    .limit(1);

  const used = row?.count ?? 0;
  const remaining = Math.max(0, limit - used);
  return {
    allowed: used < limit,
    remaining,
    limit,
  };
}

/**
 * Increment `daily_usage` for **today (UTC)**. Idempotent per call; callers
 * should not double-invoke for the same logical action.
 */
export async function incrementDailyUsage(
  userId: string,
  metric: UsageMetric,
  amount = 1
): Promise<void> {
  if (amount <= 0) return;
  const today = utcTodayDate();
  const [existing] = await db
    .select({ id: dailyUsage.id, count: dailyUsage.count })
    .from(dailyUsage)
    .where(
      and(
        eq(dailyUsage.userId, userId),
        eq(dailyUsage.usageDate, today),
        eq(dailyUsage.metric, metric)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .update(dailyUsage)
      .set({ count: existing.count + amount })
      .where(eq(dailyUsage.id, existing.id));
  } else {
    await db.insert(dailyUsage).values({
      userId,
      usageDate: today,
      metric,
      count: amount,
    });
  }
}

export async function deductCredits(
  userId: string,
  amount: number
): Promise<{ ok: boolean; balance: number }> {
  const [cur] = await db
    .select({ balance: userCredits.balance })
    .from(userCredits)
    .where(eq(userCredits.userId, userId))
    .limit(1);

  if (amount <= 0) {
    return { ok: true, balance: cur?.balance ?? 0 };
  }

  if (!cur) {
    return { ok: false, balance: 0 };
  }

  const [updated] = await db
    .update(userCredits)
    .set({
      balance: sql`${userCredits.balance} - ${amount}`,
      updatedAt: new Date(),
    })
    .where(
      and(eq(userCredits.userId, userId), gte(userCredits.balance, amount))
    )
    .returning({ balance: userCredits.balance });

  if (!updated) {
    return { ok: false, balance: cur.balance };
  }
  return { ok: true, balance: updated.balance };
}
