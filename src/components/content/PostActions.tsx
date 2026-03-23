"use client";

import { archivePost, deletePost } from "@/app/(studio)/studio/content/actions";

type Props = {
  postId: string;
  status: string;
};

export function PostActions({ postId, status }: Props) {
  if (status === "archived") {
    return (
      <div className="flex gap-3">
        <span className="text-sm text-[var(--color-text-tertiary)]">Archived</span>
        <form action={deletePost}>
          <input type="hidden" name="postId" value={postId} />
          <button
            type="submit"
            className="text-sm text-red-500 hover:text-red-600"
            onClick={(e) => {
              if (
                !confirm(
                  "Delete permanently? This cannot be undone. Your integrity record will retain the event."
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            Delete permanently
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex gap-4">
      <a
        href={`/studio/content/new?edit=${postId}`}
        className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 py-2 text-sm text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-raised)]"
      >
        Edit
      </a>
      <form action={archivePost}>
        <input type="hidden" name="postId" value={postId} />
        <button
          type="submit"
          className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 py-2 text-sm text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface-raised)]"
        >
          Archive
        </button>
      </form>
    </div>
  );
}
