import Link from "next/link";

export default function CommunitiesPage() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-semibold text-[var(--color-text-primary)]">
          Communities
        </h1>
        <p className="mt-2 text-[var(--color-text-secondary)]">
          Circles, projects, and cohorts — a calmer way to gather around shared
          work. We&apos;re building discovery and membership here next.
        </p>
        <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-6">
          <p className="text-sm text-[var(--color-text-tertiary)]">
            There aren&apos;t any public communities to join yet. Follow the feed
            and your attunements for now — we&apos;ll announce communities here.
          </p>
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
