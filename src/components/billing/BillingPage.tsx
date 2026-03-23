import Link from "next/link";
import type { SubscriptionPlan } from "@/lib/db/schema";
import { BillingActions, type BillingActionsPack } from "./BillingActions";

export interface BillingSnapshot {
  plan: SubscriptionPlan | null;
  creditBalance: number;
  todayPostCount: number;
  dailyPostLimit: number | null;
  stripeEnabled: boolean;
  /** Slug of the paid tier users upgrade to (e.g. signal) */
  paidPlanSlug: string;
  paidPlanHasStripePrice: boolean;
  hasPaidSubscription: boolean;
  subscriptionPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  creditPacks: BillingActionsPack[];
}

interface Props {
  snapshot: BillingSnapshot;
}

export function BillingPage({ snapshot }: Props) {
  const {
    plan,
    creditBalance,
    todayPostCount,
    dailyPostLimit,
    stripeEnabled,
    paidPlanSlug,
    paidPlanHasStripePrice,
    hasPaidSubscription,
    subscriptionPeriodEnd,
    cancelAtPeriodEnd,
    creditPacks,
  } = snapshot;

  return (
    <div className="space-y-8">
      <section className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-5">
        <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Current plan
        </h2>
        <p className="mt-2 font-display text-xl text-[var(--color-text-primary)]">
          {plan?.name ?? "—"}
        </p>
        {plan?.description ? (
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {plan.description}
          </p>
        ) : null}

        <BillingActions
          stripeEnabled={stripeEnabled}
          currentPlanSlug={plan?.slug ?? null}
          paidPlanSlug={paidPlanSlug}
          paidPlanHasStripePrice={paidPlanHasStripePrice}
          hasPaidSubscription={hasPaidSubscription}
          subscriptionPeriodEnd={subscriptionPeriodEnd}
          cancelAtPeriodEnd={cancelAtPeriodEnd}
          creditPacks={creditPacks}
        />

        <Link
          href="/pricing"
          className="mt-4 inline-block text-sm font-medium text-[var(--color-brand-primary)] hover:underline"
        >
          Compare plans →
        </Link>
      </section>

      <section className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-5">
        <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Credits
        </h2>
        <p className="mt-2 font-mono text-2xl text-[var(--color-text-primary)]">
          {creditBalance}
        </p>
        <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
          Purchase credit packs below when Stripe prices are configured.
        </p>
      </section>

      <section className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-5">
        <h2 className="text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Today (UTC)
        </h2>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
          Posts published:{" "}
          <span className="font-mono text-[var(--color-text-primary)]">
            {todayPostCount}
          </span>
          {dailyPostLimit != null ? (
            <>
              {" "}
              /{" "}
              <span className="font-mono">{dailyPostLimit}</span> (plan limit)
            </>
          ) : (
            <span className="text-[var(--color-text-tertiary)]">
              {" "}
              (no daily cap)
            </span>
          )}
        </p>
      </section>
    </div>
  );
}
