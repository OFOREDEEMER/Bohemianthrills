"use client";

import { PostVisibility } from "@/types/social";

const OPTIONS: {
  id: PostVisibility;
  label: string;
  description: string;
  disabled?: boolean;
  soon?: boolean;
}[] = [
  {
    id: PostVisibility.PUBLIC,
    label: "Public",
    description: "Visible platform-wide in discovery and attuned feeds.",
  },
  {
    id: PostVisibility.INTIMATE,
    label: "Intimate",
    description: "Intimate — attuned community only.",
  },
  {
    id: PostVisibility.RITUAL,
    label: "Ritual",
    description: "Ritual — your Ritual circle only.",
  },
];

interface Props {
  value: PostVisibility;
  onChange: (m: PostVisibility) => void;
  disabled?: boolean;
}

export function PostModeSelector({ value, onChange, disabled }: Props) {
  return (
    <div role="group" aria-label="Distribution scope">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
        Post visibility
      </p>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={disabled || opt.disabled}
            title={opt.soon ? "Available in a future update" : undefined}
            onClick={() => !opt.disabled && onChange(opt.id)}
            className={`min-h-[44px] rounded-full border px-4 py-2 text-left text-sm transition-[var(--transition-base)] ${
              value === opt.id
                ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]/15 text-[var(--color-text-primary)]"
                : "border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]"
            } ${opt.disabled ? "cursor-not-allowed opacity-50" : ""}`}
            aria-pressed={value === opt.id}
            aria-disabled={opt.disabled}
          >
            <span className="font-medium">{opt.label}</span>
            {opt.soon && (
              <span className="ml-2 font-mono text-[10px] text-[var(--color-text-tertiary)]">
                Soon
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
