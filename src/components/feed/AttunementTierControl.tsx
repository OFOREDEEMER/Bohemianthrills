"use client";

import { useEffect, useState } from "react";

export type AttunementTier = "all" | "highlights" | "occasional";

const STORAGE_PREFIX = "bt.xyz.attune.";

interface Props {
  creatorId: string;
  creatorLabel: string;
}

export function AttunementTierControl({ creatorId, creatorLabel }: Props) {
  const key = `${STORAGE_PREFIX}${creatorId}`;
  const [tier, setTier] = useState<AttunementTier>("all");

  useEffect(() => {
    try {
      const v = localStorage.getItem(key) as AttunementTier | null;
      if (v === "all" || v === "highlights" || v === "occasional") setTier(v);
    } catch {
      /* ignore */
    }
  }, [key]);

  const persist = (t: AttunementTier) => {
    setTier(t);
    try {
      localStorage.setItem(key, t);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-3"
      role="group"
      aria-label={`Feed preference for ${creatorLabel}`}
    >
      <p className="text-xs text-[var(--color-text-tertiary)]">
        Your feed preference for this creator
      </p>
      <p className="mt-1 text-sm font-medium text-[var(--color-text-primary)]">
        {creatorLabel}
      </p>
      <div className="mt-2 flex flex-col gap-1">
        {(
          [
            { id: "all" as const, label: "All posts" },
            {
              id: "highlights" as const,
              label: "Highlights (≥5 Resonances in 24h)",
            },
            { id: "occasional" as const, label: "Occasional digest" },
          ] as const
        ).map((opt) => (
          <label
            key={opt.id}
            className="flex cursor-pointer items-center gap-2 text-sm text-[var(--color-text-secondary)]"
          >
            <input
              type="radio"
              name={`attune-${creatorId}`}
              checked={tier === opt.id}
              onChange={() => persist(opt.id)}
              className="accent-[var(--color-brand-primary)]"
            />
            {opt.label}
          </label>
        ))}
      </div>
    </div>
  );
}
