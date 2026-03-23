"use client";

type Props = {
  delta: number | null;
  direction: "rising" | "declining" | "stable" | null;
  days?: 7 | 30;
};

export function TrajectoryIndicator({ delta, direction, days = 7 }: Props) {
  if (delta === null || direction === null) {
    return (
      <span className="text-xs text-[var(--color-text-tertiary)]">
        Not enough data yet
      </span>
    );
  }

  const icon =
    direction === "rising" ? "↑" : direction === "declining" ? "↓" : "→";
  const colorClass =
    direction === "rising"
      ? "text-emerald-600 dark:text-emerald-400"
      : direction === "declining"
        ? "text-red-500 dark:text-red-400"
        : "text-[var(--color-text-tertiary)]";

  const absVal = Math.abs(delta).toFixed(1);

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium ${colorClass}`}
    >
      <span>{icon}</span>
      <span>{absVal} pts</span>
      <span className="font-normal text-[var(--color-text-tertiary)]">
        {days}d
      </span>
    </span>
  );
}
