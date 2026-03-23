"use client";

import { ContentMode } from "@/types/composer";

const MODES: { id: ContentMode; label: string }[] = [
  { id: ContentMode.HUMAN, label: "Human" },
  { id: ContentMode.CO_CREATION, label: "Co-Creation" },
  { id: ContentMode.AI, label: "AI" },
];

interface Props {
  value: ContentMode;
  onChange: (m: ContentMode) => void;
  disabled?: boolean;
}

export function ModeSelector({ value, onChange, disabled }: Props) {
  return (
    <div
      className="flex flex-wrap gap-2"
      role="group"
      aria-label="Content authenticity mode"
    >
      {MODES.map((m) => {
        const active = value === m.id;
        const base =
          "min-h-[44px] flex-1 min-w-[100px] rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-[var(--transition-base)] disabled:opacity-50";

        if (m.id === ContentMode.CO_CREATION) {
          return (
            <button
              key={m.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(m.id)}
              className={`rounded-[var(--radius-md)] p-[2px] transition-[var(--transition-base)] ${
                active
                  ? "bg-gradient-to-r from-[var(--color-brand-primary)] to-[var(--color-brand-secondary)]"
                  : "bg-[var(--color-border-default)]"
              }`}
              aria-pressed={active}
            >
              <span
                className={`flex min-h-[40px] w-full items-center justify-center rounded-[calc(var(--radius-md)-2px)] px-3 ${
                  active
                    ? "bg-[var(--color-surface-raised)] text-[var(--color-text-primary)]"
                    : "bg-[var(--color-surface-overlay)] text-[var(--color-text-secondary)]"
                }`}
              >
                {m.label}
              </span>
            </button>
          );
        }

        const state = active
          ? m.id === ContentMode.AI
            ? "border-2 border-[var(--color-border-brand)] bg-[var(--color-surface-interactive)] text-[var(--color-text-primary)]"
            : "border border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]/20 text-[var(--color-text-primary)]"
          : "border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]";

        return (
          <button
            key={m.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(m.id)}
            className={`${base} ${state}`}
            aria-pressed={active}
          >
            {m.label}
          </button>
        );
      })}
    </div>
  );
}
