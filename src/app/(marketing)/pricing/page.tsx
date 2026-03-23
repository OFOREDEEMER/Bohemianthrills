import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { PricingCheckoutSection } from "@/components/pricing/PricingCheckoutSection";
import { db } from "@/lib/db";
import { creditPacks, subscriptionPlans } from "@/lib/db/schema";

export default async function PricingPage() {
  const { user } = await getSession();

  const plans = await db
    .select()
    .from(subscriptionPlans)
    .where(eq(subscriptionPlans.isActive, true))
    .orderBy(asc(subscriptionPlans.sortOrder));

  const packs = await db
    .select()
    .from(creditPacks)
    .where(eq(creditPacks.isActive, true))
    .orderBy(asc(creditPacks.sortOrder));

  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY?.trim());

  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="font-display text-3xl text-[var(--color-text-primary)]">
        Pricing
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
        Choose a plan or add credits. Subscriptions and purchases sync to your
        account automatically after checkout.
      </p>

      <PricingCheckoutSection
        plans={plans}
        packs={packs}
        isSignedIn={Boolean(user)}
        stripeEnabled={stripeEnabled}
      />

      <div className="mt-12 flex flex-wrap gap-4">
        <Link
          href="/sign-in"
          className="rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-medium text-[var(--color-text-inverse)]"
        >
          Sign in
        </Link>
        <Link
          href="/settings/billing"
          className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-5 py-2.5 text-sm text-[var(--color-text-primary)]"
        >
          Billing settings
        </Link>
      </div>
    </div>
  );
}
