import Link from "next/link";

export default function LightPage() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Light
        </h1>
        <p className="mt-2 text-[var(--color-text-secondary)]">
          The intelligence interface — Phase 2. Talk to Sophia, Michah, or
          FA.I.T.H from here when the surface is live.
        </p>
        <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-6">
          <p className="text-sm text-[var(--color-text-tertiary)]">
            Light assistant panel (chat-style UI) will be implemented here.
            All requests route through Light core; no direct node calls from
            the client.
          </p>
          <div className="mt-4 flex gap-3">
            <span className="rounded-[var(--radius-md)] bg-[var(--color-surface-raised)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)]">
              Sophia
            </span>
            <span className="rounded-[var(--radius-md)] bg-[var(--color-surface-raised)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)]">
              Michah
            </span>
            <span className="rounded-[var(--radius-md)] bg-[var(--color-surface-raised)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)]">
              FA.I.T.H
            </span>
          </div>
        </div>
        <div className="mt-6">
          <Link
            href="/signal"
            className="text-sm text-[var(--color-brand-primary)] hover:underline"
          >
            ← Back to Feed
          </Link>
        </div>
      </div>
    </div>
  );
}
