import Link from "next/link";

/** Vault — longitudinal workspace (projects & patterns over time). */
export default function VaultPage() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Vault
        </h1>
        <p className="mt-2 text-[var(--color-text-secondary)]">
          Your body of work over time. Projects, patterns, and the long view
          of what you&apos;re building.
        </p>
        <div className="mt-8 space-y-4">
          <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-6">
            <h2 className="font-medium text-[var(--color-text-primary)]">
              Projects
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-tertiary)]">
              Coming in v2 — your creative projects and long-form work will live here.
            </p>
          </section>
          <section className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-6">
            <h2 className="font-medium text-[var(--color-text-primary)]">
              Signal patterns over time
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-tertiary)]">
              Coming in v2 — longitudinal view of your creative signal and growth.
            </p>
          </section>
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
