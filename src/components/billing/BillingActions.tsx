"use client";

import { useCallback, useState, useTransition } from "react";
import { ClientMessageBanner } from "@/components/ui/ClientMessageBanner";

export interface BillingActionsPack {
  slug: string;
  name: string;
  stripePriceId: string | null;
}

interface Props {
  stripeEnabled: boolean;
  /** Effective plan slug (e.g. free, signal) */
  currentPlanSlug: string | null;
  /** Paid plan to upgrade to (Checkout) */
  paidPlanSlug: string;
  paidPlanHasStripePrice: boolean;
  /** User has an active/trialing/past_due subscription row */
  hasPaidSubscription: boolean;
  subscriptionPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  creditPacks: BillingActionsPack[];
}

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error ?? res.statusText);
  }
  if (data.url) {
    window.location.href = data.url;
  }
}

export function BillingActions({
  stripeEnabled,
  currentPlanSlug,
  paidPlanSlug,
  paidPlanHasStripePrice,
  hasPaidSubscription,
  subscriptionPeriodEnd,
  cancelAtPeriodEnd,
  creditPacks,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const dismissError = useCallback(() => setErrorMessage(null), []);

  function reportError(e: unknown) {
    const msg =
      e instanceof Error ? e.message : "Something went wrong. Please try again.";
    setErrorMessage(msg);
  }

  if (!stripeEnabled) {
    return (
      <p className="mt-4 text-xs text-[var(--color-text-tertiary)]">
        Payments aren&apos;t available on this site right now. Please try again
        later or contact support if this continues.
      </p>
    );
  }

  const showUpgrade =
    paidPlanHasStripePrice &&
    currentPlanSlug !== paidPlanSlug &&
    !hasPaidSubscription;

  return (
    <div className="mt-4 flex flex-col gap-3">
      <ClientMessageBanner
        message={errorMessage}
        variant="error"
        onDismiss={dismissError}
      />
      {hasPaidSubscription && subscriptionPeriodEnd ? (
        <p className="text-xs text-[var(--color-text-secondary)]">
          {cancelAtPeriodEnd ? (
            <>
              Subscription ends after{" "}
              <span className="font-mono">
                {subscriptionPeriodEnd.toLocaleDateString(undefined, {
                  dateStyle: "medium",
                })}
              </span>
              .
            </>
          ) : (
            <>
              Renews on{" "}
              <span className="font-mono">
                {subscriptionPeriodEnd.toLocaleDateString(undefined, {
                  dateStyle: "medium",
                })}
              </span>
              .
            </>
          )}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {hasPaidSubscription ? (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(() =>
                postJson("/api/stripe/portal", {}).catch(reportError)
              )
            }
            className="rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-medium text-[var(--color-text-inverse)] disabled:opacity-50"
          >
            Manage subscription
          </button>
        ) : null}

        {showUpgrade ? (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(() =>
                postJson("/api/stripe/checkout/subscription", {
                  planSlug: paidPlanSlug,
                }).catch(reportError)
              )
            }
            className="rounded-[var(--radius-md)] border border-[var(--color-border-brand)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
          >
            Upgrade plan
          </button>
        ) : null}
      </div>

      {creditPacks.some((p) => p.stripePriceId) ? (
        <div className="mt-2 border-t border-[var(--color-border-default)] pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Credit packs
          </p>
          <ul className="mt-2 space-y-2">
            {creditPacks.map((p) =>
              p.stripePriceId ? (
                <li
                  key={p.slug}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-sm text-[var(--color-text-secondary)]">
                    {p.name}
                  </span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(() =>
                        postJson("/api/stripe/checkout/credits", {
                          packSlug: p.slug,
                        }).catch(reportError)
                      )
                    }
                    className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] disabled:opacity-50"
                  >
                    Buy credits
                  </button>
                </li>
              ) : null
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
