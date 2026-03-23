"use client";

const SECTIONS = [
  { key: "all", label: "Full export", description: "Everything in one JSON file" },
  { key: "posts", label: "Posts", description: "All rows in your posts table (published, drafts, etc.)" },
  { key: "drafts", label: "Drafts", description: "Composer drafts not yet published as posts" },
  { key: "ledger", label: "Soul Ledger", description: "Complete integrity record" },
  { key: "score", label: "Coherence Score", description: "Score + all events" },
  {
    key: "interactions",
    label: "Interactions",
    description: "Your resonances, amplifies, anchors",
  },
  { key: "attunements", label: "Attunements", description: "Who you follow and your followers" },
];

export function DataExportPage() {
  return (
    <div className="space-y-2">
      {SECTIONS.map((section) => (
        <div
          key={section.key}
          className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-4"
        >
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{section.label}</p>
            <p className="text-xs text-[var(--color-text-tertiary)]">{section.description}</p>
          </div>
          <a
            href={`/api/export?section=${section.key}`}
            download
            className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-overlay)]"
          >
            Download
          </a>
        </div>
      ))}
    </div>
  );
}
