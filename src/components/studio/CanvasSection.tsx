"use client";

import Link from "next/link";

export type StudioDraft = {
  id: string;
  title: string | null;
  content: string | null;
  isPinned: boolean;
  updatedAt: Date | string;
};

type Props = {
  drafts: StudioDraft[];
};

function draftPreview(draft: StudioDraft): string {
  if (draft.title) return draft.title;
  if (draft.content) {
    const plain = draft.content.replace(/<[^>]*>/g, "").trim();
    return plain.length > 60 ? plain.slice(0, 60) + "…" : plain;
  }
  return "Untitled draft";
}

function timeAgo(date: Date | string): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

export function CanvasSection({ drafts }: Props) {
  return (
    <section className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <h2 className="min-w-0 font-display text-xl text-[var(--color-text-primary)]">
            What are you making today?
          </h2>
          <Link
            href="/studio/content/new"
            className="inline-flex shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            New
          </Link>
        </div>

        {drafts.length > 0 ? (
          <div className="mt-6 hidden space-y-2 sm:block">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
              Drafts
            </p>
            {drafts.map((draft) => (
              <Link
                key={draft.id}
                href={`/studio/content/new?draft=${draft.id}`}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3 transition-colors hover:bg-[var(--color-surface-overlay)]"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {draft.isPinned && (
                    <span className="shrink-0 text-xs text-[var(--color-text-tertiary)]">
                      📌
                    </span>
                  )}
                  <span className="truncate text-sm text-[var(--color-text-primary)]">
                    {draftPreview(draft)}
                  </span>
                </div>
                <span className="ml-4 shrink-0 text-xs text-[var(--color-text-tertiary)]">
                  {timeAgo(draft.updatedAt)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-6 hidden text-sm text-[var(--color-text-tertiary)] sm:block">
            No drafts yet. Start writing — drafts save automatically.
          </p>
        )}
      </div>
    </section>
  );
}
