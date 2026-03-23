"use client";

export type ContentModeMvp = "HUMAN" | "CO_CREATION" | "AI";

const MODES: { id: ContentModeMvp; label: string; note?: string }[] = [
  { id: "HUMAN", label: "Human" },
  {
    id: "CO_CREATION",
    label: "Co-Creation",
    note: "This post reflects a collaboration.",
  },
  { id: "AI", label: "AI-assisted" },
];

interface Props {
  value: ContentModeMvp;
  onChange: (m: ContentModeMvp) => void;
}

export function ModeSelectorMvp({ value, onChange }: Props) {
  return (
    <div role="group" aria-label="Content mode">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
        Mode
      </p>
      <div className="flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-medium ${
              value === m.id
                ? m.id === "AI"
                  ? "border-[var(--color-border-brand)] bg-[var(--color-surface-interactive)] text-[var(--color-text-primary)]"
                  : "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]/15 text-[var(--color-text-primary)]"
                : "border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] text-[var(--color-text-secondary)]"
            }`}
            aria-pressed={value === m.id}
          >
            {m.label}
          </button>
        ))}
      </div>
      {value === "CO_CREATION" && (
        <p className="mt-2 text-xs text-[var(--color-text-tertiary)]">
          {MODES.find((x) => x.id === "CO_CREATION")?.note}
        </p>
      )}
      {value === "AI" && (
        <p className="mt-2 text-xs font-mono uppercase tracking-wide text-[var(--color-text-brand)]">
          AI-assisted
        </p>
      )}
    </div>
  );
}
