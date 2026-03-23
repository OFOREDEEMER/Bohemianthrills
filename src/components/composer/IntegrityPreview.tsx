"use client";

import { ContentMode, PostVisibility } from "@/types/social";
import type { PostFormType } from "@/types/composer";

interface Props {
  contentMode: ContentMode;
  postMode: PostVisibility;
  postType: PostFormType;
  wordCount: number;
}

const modeLabel: Record<ContentMode, string> = {
  [ContentMode.HUMAN]: "Human",
  [ContentMode.CO_CREATION]: "Co-Creation",
  [ContentMode.AI]: "AI",
};

const distLabel: Record<PostVisibility, string> = {
  [PostVisibility.PUBLIC]: "Public",
  [PostVisibility.INTIMATE]: "Intimate — attuned community only",
  [PostVisibility.RITUAL]: "Ritual — your Ritual circle only",
};

export function IntegrityPreview({
  contentMode,
  postMode,
  postType,
  wordCount,
}: Props) {
  const readMinutes =
    postType === "LONG_FORM" ? Math.max(1, Math.ceil(wordCount / 200)) : null;

  return (
    <aside
      className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-5"
      aria-label="Integrity preview"
    >
      <h2 className="font-display text-lg text-[var(--color-text-primary)]">
        Preview
      </h2>
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Authenticity stamp
        </p>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Will show as:{" "}
          <span className="font-medium text-[var(--color-text-primary)]">
            {modeLabel[contentMode]}
          </span>
        </p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Distribution
        </p>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          {distLabel[postMode]}
        </p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-wide text-[var(--color-text-tertiary)]">
          Format
        </p>
        <p className="mt-1 font-mono text-sm text-[var(--color-text-secondary)]">
          {postType.replace(/_/g, " ")}
        </p>
      </div>
      {readMinutes !== null && (
        <div>
          <p className="text-xs uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Est. read
          </p>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            ~{readMinutes} min · {wordCount.toLocaleString()} words
          </p>
        </div>
      )}
      <p className="border-t border-[var(--color-border-subtle)] pt-3 text-xs text-[var(--color-text-tertiary)]">
        Integrity scoring connects in Phase 2. Values shown are illustrative only.
      </p>
    </aside>
  );
}
