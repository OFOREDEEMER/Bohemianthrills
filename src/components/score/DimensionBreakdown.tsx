"use client";

import { useState } from "react";

type DimDef = {
  key: string;
  label: string;
  description: string;
  activationNote?: string;
};

const DIMENSIONS: DimDef[] = [
  {
    key: "dimContentCoherence",
    label: "Content Coherence",
    description:
      "How consistently your posts reflect a coherent creative identity. Builds from patterns across your body of work.",
  },
  {
    key: "dimClarity",
    label: "Clarity",
    description:
      "The precision and intentionality of your expression. Posts that communicate clearly with purpose score higher.",
  },
  {
    key: "dimInnovation",
    label: "Innovation",
    description:
      "How often your work introduces fresh ideas, forms, or perspectives relative to your own prior posts.",
  },
  {
    key: "dimCreativeConsistency",
    label: "Creative Consistency",
    description:
      "The regularity and reliability of your creative output. Not frequency alone — but consistent signal.",
  },
  {
    key: "dimCoCreativeBalance",
    label: "Co-Creative Balance",
    description:
      "The relationship between human-authored and AI-assisted work in your output. Balance is rewarded; full automation is noted.",
  },
  {
    key: "dimCommunityConduct",
    label: "Community Conduct",
    description:
      "How you engage within the platform. Resonates, anchors, and constructive presence build this dimension.",
  },
  {
    key: "dimCommerceIntegrity",
    label: "Commerce Integrity",
    description:
      "Activates when you have a store or offer products. Reflects alignment between creative identity and commercial practice.",
    activationNote: "Activates when you open a store",
  },
  {
    key: "dimDepthOfSignal",
    label: "Depth of Signal",
    description:
      "The richness and resonance of what you publish. Community engagement (resonates, anchors) reflects this back.",
  },
  {
    key: "dimOriginality",
    label: "Originality",
    description:
      "Assessed through content hashing and pattern analysis. Your voice, distinct from the noise.",
  },
  {
    key: "dimRepairIndex",
    label: "Repair Index",
    description:
      "A modest positive signal when you publicly acknowledge and repair conduct. Not gameable — capped contribution by design.",
  },
  {
    key: "dimPresenceConsistency",
    label: "Presence Consistency",
    description:
      "The steadiness of your creative presence over time. Gaps are noted; sustained presence compounds.",
  },
  {
    key: "dimCrossPlatformAlignment",
    label: "Cross-Platform Alignment",
    description:
      "Activates when you connect external platforms. Reflects consistency of creative identity across your presence.",
    activationNote: "Activates when you connect external platforms",
  },
];

type Props = {
  score: Record<string, unknown>;
};

export function DimensionBreakdown({ score }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {DIMENSIONS.map((dim) => {
        const rawVal = score[dim.key];
        const val = rawVal != null ? parseFloat(String(rawVal)) : null;
        const isActive = !dim.activationNote;
        const isOpen = expanded === dim.key;

        return (
          <div key={dim.key}>
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? null : dim.key)}
              className="w-full text-left"
              aria-expanded={isOpen}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`text-sm ${
                    isActive
                      ? "text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-tertiary)]"
                  }`}
                >
                  {dim.label}
                  {!isActive && (
                    <span className="ml-2 text-xs opacity-60">
                      {dim.activationNote}
                    </span>
                  )}
                </span>
                {isActive && val != null ? (
                  <span className="shrink-0 font-mono text-xs text-[var(--color-text-tertiary)]">
                    {val.toFixed(1)}
                  </span>
                ) : (
                  <span className="shrink-0 font-mono text-xs text-[var(--color-text-tertiary)]">
                    —
                  </span>
                )}
              </div>
              {isActive && (
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--color-surface-overlay)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-accent)] transition-all"
                    style={{ width: `${val ?? 0}%` }}
                  />
                </div>
              )}
            </button>
            {isOpen && (
              <p className="mt-2 pl-0 text-xs leading-relaxed text-[var(--color-text-tertiary)]">
                {dim.description}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
