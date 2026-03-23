import { formatRelativeTime } from "@/lib/relative-time";

type LedgerEntry = {
  id: string;
  stampType: string;
  label: string;
  description: string;
  isMilestone: boolean;
  milestoneLabel: string | null;
  createdAt: Date | string;
};

type Props = {
  entries: LedgerEntry[];
  isOwner: boolean;
};

const STAMP_ICONS: Record<string, string> = {
  account_created: "◇",
  content_published: "·",
  band_crossed: "◆",
  integrity_milestone: "◆",
  authorship_verified: "○",
  repair_acknowledged: "△",
  platform_milestone: "★",
};

function createdIso(createdAt: Date | string): string {
  return typeof createdAt === "string" ? createdAt : createdAt.toISOString();
}

export function SoulLedgerTimeline({ entries, isOwner }: Props) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-tertiary)]">
        {isOwner
          ? "Your integrity record begins with your first published post."
          : "No public integrity record entries yet."}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      <p className="mb-4 text-xs text-[var(--color-text-tertiary)]">
        An immutable record of creative presence and platform conduct.
      </p>
      {entries.map((entry) => (
        <div
          key={entry.id}
          className={`flex gap-3 py-3 ${
            entry.isMilestone
              ? "border-l-2 border-[var(--color-accent)] pl-3"
              : "pl-4"
          }`}
        >
          <span className="mt-0.5 shrink-0 font-mono text-sm text-[var(--color-text-tertiary)]">
            {STAMP_ICONS[entry.stampType] ?? "·"}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              {entry.label}
            </p>
            {entry.isMilestone && (
              <p className="text-xs text-[var(--color-text-secondary)]">
                {entry.description}
              </p>
            )}
            <p className="mt-0.5 font-mono text-xs text-[var(--color-text-tertiary)]">
              {formatRelativeTime(createdIso(entry.createdAt))}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
