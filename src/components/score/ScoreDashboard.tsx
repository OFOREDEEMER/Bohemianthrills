"use client";

import { CoherenceBadge } from "@/components/studio/CoherenceBadge";
import { TrajectoryIndicator } from "@/components/studio/TrajectoryIndicator";
import { DimensionBreakdown } from "./DimensionBreakdown";
import { ScoreEventLog } from "./ScoreEventLog";
import { ScoreExplainer } from "./ScoreExplainer";

type ScoreRow = {
  band: string;
  score: string | unknown;
  dimContentCoherence: string | unknown | null;
  dimClarity: string | unknown | null;
  dimInnovation: string | unknown | null;
  dimCreativeConsistency: string | unknown | null;
  dimCoCreativeBalance: string | unknown | null;
  dimCommunityConduct: string | unknown | null;
  dimCommerceIntegrity: string | unknown | null;
  dimDepthOfSignal: string | unknown | null;
  dimOriginality: string | unknown | null;
  dimRepairIndex: string | unknown | null;
  dimPresenceConsistency: string | unknown | null;
  dimCrossPlatformAlignment: string | unknown | null;
};

type Trajectory = {
  delta: number;
  direction: "rising" | "declining" | "stable";
} | null;

type Event = {
  id: string;
  eventType: string;
  dimension: string | null;
  scoreDelta: string | unknown;
  scoreAfter: string | unknown;
  bandBefore: string | null;
  bandAfter: string | null;
  occurredAt: Date | string;
};

type Props = {
  score: ScoreRow | null;
  trajectory7: Trajectory;
  trajectory30: Trajectory;
  recentEvents: Event[];
};

export function ScoreDashboard({
  score,
  trajectory7,
  trajectory30,
  recentEvents,
}: Props) {
  const scoreVal = score ? parseFloat(String(score.score)) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10">
      <div>
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          Coherence Score
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-tertiary)]">
          Your creative practice, reflected back. Visible only to you.
        </p>
      </div>

      {score ? (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-6">
          <div className="flex flex-wrap items-center gap-4">
            <CoherenceBadge
              band={score.band}
              score={String(score.score)}
              size="lg"
            />
            <div className="flex gap-4">
              <div className="flex flex-col">
                <span className="text-xs text-[var(--color-text-tertiary)]">
                  7 days
                </span>
                <TrajectoryIndicator
                  delta={trajectory7?.delta ?? null}
                  direction={trajectory7?.direction ?? null}
                  days={7}
                />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-[var(--color-text-tertiary)]">
                  30 days
                </span>
                <TrajectoryIndicator
                  delta={trajectory30?.delta ?? null}
                  direction={trajectory30?.direction ?? null}
                  days={30}
                />
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-[var(--color-text-tertiary)]">
            Score: {scoreVal != null && !Number.isNaN(scoreVal) ? scoreVal.toFixed(1) : "—"} / 100 · Updates in real time
          </p>
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-6">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Publish your first post to begin your Coherence Score. The score
            builds from your creative output and platform presence over time.
          </p>
        </div>
      )}

      {score && (
        <section>
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Dimensions
          </h2>
          <DimensionBreakdown score={score as Record<string, unknown>} />
        </section>
      )}

      {recentEvents.length > 0 && (
        <section>
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Recent activity
          </h2>
          <ScoreEventLog events={recentEvents} />
        </section>
      )}

      <section>
        <ScoreExplainer />
      </section>
    </div>
  );
}
