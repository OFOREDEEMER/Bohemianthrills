import { formatRelativeTime } from "@/lib/relative-time";

type Event = {
  id: string;
  eventType: string;
  dimension: string | null;
  scoreDelta: unknown;
  scoreAfter: unknown;
  occurredAt: Date | string;
};

const EVENT_LABELS: Record<string, string> = {
  post_published: "Post published",
  post_published_depth: "Depth signal",
  resonate_received: "Resonance received",
  anchor_received: "Anchor received",
  block_received: "Conduct flag",
  repair_acknowledged: "Repair acknowledged",
  band_crossed: "Band crossed",
};

const DIM_LABELS: Record<string, string> = {
  dimContentCoherence: "Content Coherence",
  dimClarity: "Clarity",
  dimInnovation: "Innovation",
  dimCreativeConsistency: "Creative Consistency",
  dimCoCreativeBalance: "Co-Creative Balance",
  dimCommunityConduct: "Community Conduct",
  dimCommerceIntegrity: "Commerce Integrity",
  dimDepthOfSignal: "Depth of Signal",
  dimOriginality: "Originality",
  dimRepairIndex: "Repair Index",
  dimPresenceConsistency: "Presence Consistency",
  dimCrossPlatformAlignment: "Cross-Platform Alignment",
};

function occurredIso(occurredAt: Date | string): string {
  return typeof occurredAt === "string" ? occurredAt : occurredAt.toISOString();
}

export function ScoreEventLog({ events }: { events: Event[] }) {
  return (
    <div className="divide-y divide-[var(--color-border-subtle)] rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)]">
      {events.map((event) => {
        const delta = parseFloat(String(event.scoreDelta ?? 0));
        const isPositive = delta >= 0;
        return (
          <div
            key={event.id}
            className="flex items-center justify-between px-4 py-3"
          >
            <div>
              <p className="text-sm text-[var(--color-text-primary)]">
                {EVENT_LABELS[event.eventType] ?? event.eventType}
              </p>
              {event.dimension && (
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  {DIM_LABELS[event.dimension] ?? event.dimension}
                </p>
              )}
              <p className="font-mono text-xs text-[var(--color-text-tertiary)]">
                {formatRelativeTime(occurredIso(event.occurredAt))}
              </p>
            </div>
            <span
              className={`shrink-0 font-mono text-sm font-medium ${
                isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-500 dark:text-red-400"
              }`}
            >
              {isPositive ? "+" : ""}
              {delta.toFixed(1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
