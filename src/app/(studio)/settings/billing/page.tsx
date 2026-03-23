import { redirect } from "next/navigation";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  creditPacks,
  dailyUsage,
  subscriptionPlans,
  userCredits,
  userSubscriptions,
} from "@/lib/db/schema";
import { BillingPage } from "@/components/billing/BillingPage";
import { getEffectivePlanForUser, utcTodayDate } from "@/lib/usage-limits";
import { USAGE_METRICS } from "@/lib/usage-metrics";

export default async function BillingSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const plan = await getEffectivePlanForUser(user.id);

  const [credits] = await db
    .select({ balance: userCredits.balance })
    .from(userCredits)
    .where(eq(userCredits.userId, user.id))
    .limit(1);

  const today = utcTodayDate();
  const [usageRow] = await db
    .select({ count: dailyUsage.count })
    .from(dailyUsage)
    .where(
      and(
        eq(dailyUsage.userId, user.id),
        eq(dailyUsage.usageDate, today),
        eq(dailyUsage.metric, USAGE_METRICS.POST_PUBLISH)
      )
    )
    .limit(1);

  const [signalPlan] = await db
    .select({
      slug: subscriptionPlans.slug,
      stripePriceId: subscriptionPlans.stripePriceId,
    })
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.slug, "signal"))
    .limit(1);

  const [subscriptionRow] = await db
    .select()
    .from(userSubscriptions)
    .where(
      and(
        eq(userSubscriptions.userId, user.id),
        inArray(userSubscriptions.status, ["active", "trialing", "past_due"])
      )
    )
    .orderBy(desc(userSubscriptions.createdAt))
    .limit(1);

  const packs = await db
    .select({
      slug: creditPacks.slug,
      name: creditPacks.name,
      stripePriceId: creditPacks.stripePriceId,
    })
    .from(creditPacks)
    .where(eq(creditPacks.isActive, true))
    .orderBy(asc(creditPacks.sortOrder));

  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY?.trim());

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-2 text-2xl text-[var(--color-text-primary)]">
        Billing
      </h1>
      <p className="mb-8 text-sm text-[var(--color-text-tertiary)]">
        Manage your subscription, credits, and usage. Webhooks keep Stripe and
        your plan in sync.
      </p>
      <BillingPage
        snapshot={{
          plan: plan ?? null,
          creditBalance: credits?.balance ?? 0,
          todayPostCount: usageRow?.count ?? 0,
          dailyPostLimit: plan?.dailyPostLimit ?? null,
          stripeEnabled,
          paidPlanSlug: signalPlan?.slug ?? "signal",
          paidPlanHasStripePrice: Boolean(signalPlan?.stripePriceId),
          hasPaidSubscription: Boolean(subscriptionRow),
          subscriptionPeriodEnd: subscriptionRow?.currentPeriodEnd ?? null,
          cancelAtPeriodEnd: subscriptionRow?.cancelAtPeriodEnd ?? false,
          creditPacks: packs,
        }}
      />
    </div>
  );
}
