"use client";

export type Visibility = "PUBLIC" | "INTIMATE" | "RITUAL";

const OPTIONS: { id: Visibility; label: string; hint: string }[] = [
  { id: "PUBLIC", label: "Public", hint: "Open to the network." },
  {
    id: "INTIMATE",
    label: "Intimate",
    hint: "Visible to your attuned community only.",
  },
  {
    id: "RITUAL",
    label: "Ritual",
    hint: "Visible to your Ritual circle only.",
  },
];

interface Props {
  value: Visibility;
  onChange: (v: Visibility) => void;
}

export function VisibilitySelector({ value, onChange }: Props) {
  return (
    <div role="group" aria-label="Post visibility">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
        Visibility
      </p>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            title={opt.hint}
            className={`min-h-[44px] rounded-full border px-4 py-2 text-left text-sm transition-[var(--transition-base)] ${
              value === opt.id
                ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]/15 text-[var(--color-text-primary)]"
                : "border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-strong)]"
            }`}
            aria-pressed={value === opt.id}
          >
            <span className="font-medium">{opt.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
