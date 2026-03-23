"use client";

type Props = {
  band: string;
  score?: string | null;
  size?: "sm" | "md" | "lg";
};

const BAND_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  unscored: {
    bg: "bg-[var(--color-surface-raised)]",
    text: "text-[var(--color-text-tertiary)]",
    dot: "text-[var(--color-text-tertiary)]",
  },
  latent: {
    bg: "bg-[var(--color-surface-raised)]",
    text: "text-[var(--color-text-secondary)]",
    dot: "text-[var(--color-text-secondary)]",
  },
  current: {
    bg: "bg-amber-50 dark:bg-amber-950/20",
    text: "text-amber-700 dark:text-amber-400",
    dot: "text-amber-500",
  },
  kindled: {
    bg: "bg-orange-50 dark:bg-orange-950/20",
    text: "text-orange-700 dark:text-orange-400",
    dot: "text-orange-500",
  },
  beacon: {
    bg: "bg-violet-50 dark:bg-violet-950/20",
    text: "text-violet-700 dark:text-violet-400",
    dot: "text-violet-500",
  },
  luminant: {
    bg: "bg-yellow-50 dark:bg-yellow-900/20",
    text: "text-yellow-700 dark:text-yellow-300",
    dot: "text-yellow-500",
  },
};

const BAND_LABELS: Record<string, string> = {
  unscored: "Unscored",
  latent: "Latent",
  current: "Current",
  kindled: "Kindled",
  beacon: "Beacon",
  luminant: "Luminant",
};

export function CoherenceBadge({ band, score, size = "md" }: Props) {
  const colors = BAND_COLORS[band] ?? BAND_COLORS.unscored;
  const label = BAND_LABELS[band] ?? band;

  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs gap-1",
    md: "px-3 py-1 text-sm gap-1.5",
    lg: "px-4 py-1.5 text-base gap-2",
  }[size];

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${colors.bg} ${colors.text} ${sizeClasses}`}
    >
      <span className={colors.dot}>◆</span>
      <span>{label}</span>
      {score != null && (
        <span className="opacity-70">· {parseFloat(score).toFixed(1)}</span>
      )}
    </span>
  );
}
