"use client";

import { useState } from "react";

export function ScoreExplainer() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span className="text-sm font-medium text-[var(--color-text-primary)]">
          How the Coherence Score works
        </span>
        <span className="text-sm text-[var(--color-text-tertiary)]">
          {open ? "↑" : "↓"}
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-[var(--color-border-subtle)] px-5 py-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          <p>
            The Coherence Score reflects the quality and consistency of your
            creative practice on this platform — not your popularity.
          </p>
          <p>
            It is composed of 12 dimensions, each measuring a different aspect
            of creative integrity. Dimensions are weighted equally at baseline,
            with slight adjustments based on your creator type. The exact
            weighting is not shown — the platform doesn&apos;t reward
            optimization.
          </p>
          <p>
            The score updates in real time as you publish, interact, and build
            your presence. It cannot be gamed. Chasing the score is less
            effective than simply creating consistently with care.
          </p>
          <p>
            The Repair Index rewards public acknowledgment of conduct —
            modestly, with a cap. It is designed to make repair meaningful, not
            profitable.
          </p>
          <p>
            Post deletion does not erase score history. Events are recorded in
            your integrity record and persist even if the original content is
            removed.
          </p>
          <p className="text-xs text-[var(--color-text-tertiary)]">
            Your score is private. The band — Latent, Current, Kindled, Beacon,
            or Luminant — is visible to others only if you choose to show it.
          </p>
        </div>
      )}
    </div>
  );
}
