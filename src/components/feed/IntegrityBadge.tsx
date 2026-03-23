"use client";

import { useState } from "react";
import type { IntegrityBand } from "@/types/feed";

const BAND_STYLES: Record<
  IntegrityBand,
  { dot: string; label: string }
> = {
  nascent: {
    dot: "bg-[var(--color-integrity-nascent)]",
    label: "Nascent",
  },
  signal: {
    dot: "bg-[var(--color-integrity-signal)]",
    label: "Signal",
  },
  resonant: {
    dot: "bg-[var(--color-integrity-resonant)]",
    label: "Resonant",
  },
  coherent: {
    dot: "bg-[var(--color-integrity-coherent)]",
    label: "Coherent",
  },
  sovereign: {
    dot: "bg-[var(--color-integrity-sovereign)]",
    label: "Sovereign",
  },
};

interface Props {
  band: IntegrityBand;
  className?: string;
}

export function IntegrityBadge({ band, className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const cfg = BAND_STYLES[band];

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-[var(--color-text-secondary)]"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Integrity band ${cfg.label}. Show breakdown.`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cfg.dot}`} aria-hidden />
        {cfg.label}
      </button>
      {open && (
        <p className="absolute left-0 top-full z-10 mt-1 w-48 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-2 text-[10px] font-normal normal-case text-[var(--color-text-tertiary)] shadow-[var(--shadow-md)]">
          Bands reflect your coherence trajectory. A detailed breakdown will
          appear here as your signal history grows.
        </p>
      )}
    </div>
  );
}
