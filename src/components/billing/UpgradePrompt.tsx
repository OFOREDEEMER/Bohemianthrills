"use client";

import Link from "next/link";

type Reason = "limit" | "feature";

interface Props {
  reason?: Reason;
  metric?: string;
  onDismiss?: () => void;
}

export function UpgradePrompt({
  reason = "limit",
  metric,
  onDismiss,
}: Props) {
  const title =
    reason === "limit"
      ? "You’ve reached today’s limit"
      : "Upgrade to unlock this";

  const detail =
    reason === "limit"
      ? metric
        ? `Your plan limits how many times you can use “${metric}” per day. Upgrade for higher limits on the Signal plan.`
        : "Your plan limits daily usage. Upgrade for higher limits on the Signal plan."
      : "This feature is available on a higher tier — see Pricing or Billing.";

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border-brand)] bg-[var(--color-surface-interactive)] px-4 py-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium text-[var(--color-text-primary)]">{title}</p>
          <p className="mt-1 text-[var(--color-text-secondary)]">{detail}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {onDismiss ? (
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
            >
              Dismiss
            </button>
          ) : null}
          <Link
            href="/settings/billing"
            className="rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-inverse)]"
          >
            Billing
          </Link>
        </div>
      </div>
    </div>
  );
}
