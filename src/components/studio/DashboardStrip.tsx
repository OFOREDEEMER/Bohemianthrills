"use client";

import { CoherenceBadge } from "./CoherenceBadge";
import { TrajectoryIndicator } from "./TrajectoryIndicator";

type Props = {
  score: {
    band: string;
    score?: string | null;
  } | null;
  trajectory: {
    delta: number;
    direction: "rising" | "declining" | "stable";
  } | null;
  stats: {
    postCount: number;
    resonanceCount: number;
    anchorCount: number;
  };
  latestLedgerStamp: {
    label: string;
    stampType: string;
    createdAt: Date | string;
  } | null;
};

export function DashboardStrip({
  score,
  trajectory,
  stats,
  latestLedgerStamp,
}: Props) {
  return (
    <section className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] px-4 py-5 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center gap-3">
          {score ? (
            <>
              <CoherenceBadge
                band={score.band}
                score={score.score ?? null}
                size="md"
              />
              <TrajectoryIndicator
                delta={trajectory?.delta ?? null}
                direction={trajectory?.direction ?? null}
                days={7}
              />
            </>
          ) : (
            <span className="text-sm text-[var(--color-text-tertiary)]">
              Publish your first post to begin your Coherence Score.
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-6">
          <Stat label="Posts" value={stats.postCount} />
          <Stat label="Resonances" value={stats.resonanceCount} />
          <Stat label="Anchors" value={stats.anchorCount} />
        </div>

        {latestLedgerStamp && (
          <p className="mt-3 text-xs text-[var(--color-text-tertiary)]">
            Latest stamp:{" "}
            <span className="text-[var(--color-text-secondary)]">
              {latestLedgerStamp.label}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col">
      <span className="text-lg font-semibold tabular-nums text-[var(--color-text-primary)]">
        {value.toLocaleString()}
      </span>
      <span className="text-xs text-[var(--color-text-tertiary)]">{label}</span>
    </div>
  );
}
