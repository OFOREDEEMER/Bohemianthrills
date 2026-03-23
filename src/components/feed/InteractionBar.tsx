"use client";

import { useState } from "react";

type Props = {
  postId: string;
  initialCounts: {
    resonance: number;
    amplify: number;
    anchor: number;
  };
  initialStates: {
    resonated: boolean;
    amplified: boolean;
    anchored: boolean;
  };
  viewerId: string | null;
  /** When true, interaction API rejects — disable controls */
  isOwnPost?: boolean;
};

export function InteractionBar({
  postId,
  initialCounts,
  initialStates,
  viewerId,
  isOwnPost = false,
}: Props) {
  const [counts, setCounts] = useState(initialCounts);
  const [states, setStates] = useState(initialStates);

  async function interact(type: "RESONATE" | "AMPLIFY" | "ANCHOR") {
    if (!viewerId || isOwnPost) return;

    const res = await fetch("/api/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, type }),
    });

    if (!res.ok) return;
    const data = (await res.json()) as { toggled: boolean };

    const key =
      type === "RESONATE"
        ? "resonated"
        : type === "AMPLIFY"
          ? "amplified"
          : "anchored";
    const countKey =
      type === "RESONATE"
        ? "resonance"
        : type === "AMPLIFY"
          ? "amplify"
          : "anchor";

    setStates((s) => ({ ...s, [key]: data.toggled }));
    setCounts((c) => ({
      ...c,
      [countKey]: data.toggled
        ? c[countKey as keyof typeof c] + 1
        : Math.max(0, c[countKey as keyof typeof c] - 1),
    }));
  }

  const disabled = !viewerId || isOwnPost;

  return (
    <div className="mt-3 flex items-center gap-4">
      <InteractionBtn
        active={states.resonated}
        count={counts.resonance}
        label="Resonate"
        symbol="◇"
        onClick={() => interact("RESONATE")}
        disabled={disabled}
      />
      <InteractionBtn
        active={states.amplified}
        count={counts.amplify}
        label="Amplify"
        symbol="↑"
        onClick={() => interact("AMPLIFY")}
        disabled={disabled}
      />
      <InteractionBtn
        active={states.anchored}
        count={counts.anchor}
        label="Anchor"
        symbol="△"
        onClick={() => interact("ANCHOR")}
        disabled={disabled}
      />
    </div>
  );
}

function InteractionBtn({
  active,
  count,
  label,
  symbol,
  onClick,
  disabled,
}: {
  active: boolean;
  count: number;
  label: string;
  symbol: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex items-center gap-1.5 text-xs transition-colors disabled:cursor-default ${
        active
          ? "text-[var(--color-accent)]"
          : "text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
      } disabled:hover:text-[var(--color-text-tertiary)]`}
    >
      <span className="font-mono">{symbol}</span>
      {count > 0 && <span className="tabular-nums">{count}</span>}
    </button>
  );
}
