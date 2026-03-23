"use client";

import Link from "next/link";
import { useCallback, useState, useTransition } from "react";
import { ClientMessageBanner } from "@/components/ui/ClientMessageBanner";

export interface PricingPlanRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  priceMonthlyCents: number | null;
  dailyPostLimit: number | null;
  dailyAiUnitsLimit: number | null;
  stripePriceId: string | null;
}

export interface PricingPackRow {
  slug: string;
  name: string;
  credits: number;
  priceCents: number;
  stripePriceId: string | null;
}

interface Props {
  plans: PricingPlanRow[];
  packs: PricingPackRow[];
  isSignedIn: boolean;
  stripeEnabled: boolean;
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

export function PricingCheckoutSection({
  plans,
  packs,
  isSignedIn,
  stripeEnabled,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const dismissError = useCallback(() => setErrorMessage(null), []);

  function reportError(e: unknown) {
    const msg =
      e instanceof Error ? e.message : "Something went wrong. Please try again.";
    setErrorMessage(msg);
  }

  return (
    <>
      <ClientMessageBanner
        message={errorMessage}
        variant="error"
        onDismiss={dismissError}
      />
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {plans.map((p) => (
          <div
            key={p.id}
            className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-6"
          >
            <h2 className="font-display text-xl text-[var(--color-text-primary)]">
              {p.name}
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              {p.description ?? "—"}
            </p>
            <p className="mt-4 font-mono text-2xl text-[var(--color-text-primary)]">
              {p.priceMonthlyCents === 0 || p.priceMonthlyCents == null
                ? "$0"
                : `$${(p.priceMonthlyCents / 100).toFixed(0)}`}
              <span className="text-sm font-sans text-[var(--color-text-tertiary)]">
                /mo
              </span>
            </p>
            <ul className="mt-4 space-y-1 text-xs text-[var(--color-text-tertiary)]">
              <li>
                Daily posts:{" "}
                {p.dailyPostLimit == null ? "Unlimited" : p.dailyPostLimit}
              </li>
              <li>
                AI units / day:{" "}
                {p.dailyAiUnitsLimit == null
                  ? "Unlimited"
                  : p.dailyAiUnitsLimit}
              </li>
            </ul>

            {p.slug !== "free" && p.stripePriceId ? (
              <div className="mt-6">
                {!stripeEnabled ? (
                  <p className="text-xs text-[var(--color-text-tertiary)]">
                    Online checkout isn&apos;t available right now. Please try
                    again later.
                  </p>
                ) : !isSignedIn ? (
                  <Link
                    href="/sign-in"
                    className="inline-block rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-medium text-[var(--color-text-inverse)]"
                  >
                    Sign in to subscribe
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(() =>
                        postJson("/api/stripe/checkout/subscription", {
                          planSlug: p.slug,
                        }).catch(reportError)
                      )
                    }
                    className="rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 py-2 text-sm font-medium text-[var(--color-text-inverse)] disabled:opacity-50"
                  >
                    Subscribe
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {packs.length > 0 ? (
        <>
          <h2 className="mt-14 font-display text-2xl text-[var(--color-text-primary)]">
            Credit packs
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {packs.map((pk) => (
              <div
                key={pk.slug}
                className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-5"
              >
                <p className="font-medium text-[var(--color-text-primary)]">
                  {pk.name}
                </p>
                <p className="mt-1 font-mono text-sm text-[var(--color-text-secondary)]">
                  {pk.credits} credits · ${(pk.priceCents / 100).toFixed(2)}
                </p>
                {pk.stripePriceId ? (
                  <div className="mt-4">
                    {!stripeEnabled ? (
                      <p className="text-xs text-[var(--color-text-tertiary)]">
                        Online checkout isn&apos;t available right now.
                      </p>
                    ) : !isSignedIn ? (
                      <Link
                        href="/sign-in"
                        className="inline-block rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)]"
                      >
                        Sign in to buy
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                          startTransition(() =>
                            postJson("/api/stripe/checkout/credits", {
                              packSlug: pk.slug,
                            }).catch(reportError)
                          )
                        }
                        className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] disabled:opacity-50"
                      >
                        Buy credits
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
