"use client";

import Link from "next/link";

type Props = {
  last7Days: {
    resonances: number;
    amplifies: number;
    anchors: number;
  };
  topPost: {
    id: string;
    contentPreview: string;
    resonanceCount: number;
  } | null;
};

export function MiniAnalytics({ last7Days, topPost }: Props) {
  return (
    <section className="px-4 pb-10 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-medium text-[var(--color-text-primary)]">
              Last 7 days
            </h3>
            <Link
              href="/studio/analytics"
              className="text-xs text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-secondary)]"
            >
              Full analytics →
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <MiniStat label="Resonances" value={last7Days.resonances} />
            <MiniStat label="Amplifies" value={last7Days.amplifies} />
            <MiniStat label="Anchors" value={last7Days.anchors} />
          </div>

          {topPost && (
            <div className="mt-4 border-t border-[var(--color-border-subtle)] pt-4">
              <p className="text-xs text-[var(--color-text-tertiary)]">
                Top post this week
              </p>
              <p className="mt-1 truncate text-sm text-[var(--color-text-primary)]">
                {topPost.contentPreview}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {topPost.resonanceCount} resonances
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-lg font-semibold tabular-nums text-[var(--color-text-primary)]">
        {value}
      </p>
      <p className="text-xs text-[var(--color-text-tertiary)]">{label}</p>
    </div>
  );
}
