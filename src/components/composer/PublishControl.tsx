"use client";

interface Props {
  canPublish: boolean;
  onPublish: () => void;
  onSaveDraft: () => void;
  onDiscard: () => void;
}

export function PublishControl({
  canPublish,
  onPublish,
  onSaveDraft,
  onDiscard,
}: Props) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-[var(--color-border-default)] bg-[var(--color-surface-base)] px-4 py-4 md:static md:mx-0 md:bg-transparent md:px-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canPublish}
            onClick={onPublish}
            className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-6 py-2 font-medium text-[var(--color-text-inverse)] transition-[var(--transition-base)] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Publish
          </button>
          <button
            type="button"
            onClick={onSaveDraft}
            className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-transparent px-6 py-2 font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-overlay)]"
          >
            Save Draft
          </button>
        </div>
        <button
          type="button"
          onClick={onDiscard}
          className="min-h-[44px] text-sm text-[var(--color-text-tertiary)] hover:text-[var(--color-destructive)]"
        >
          Discard
        </button>
      </div>
    </div>
  );
}
