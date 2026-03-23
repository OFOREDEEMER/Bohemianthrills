"use client";

import Link from "next/link";
import { formatRelativeTime } from "@/lib/relative-time";

type Post = {
  id: string;
  content: string;
  contentMode: string;
  visibility: string;
  status: string;
  resonanceCount: number;
  amplifyCount: number;
  anchorCount: number;
  publishedAt: Date | string;
  scheduledFor: Date | string | null;
};

const STATUS_LABELS: Record<string, string> = {
  published: "Published",
  scheduled: "Scheduled",
  draft: "Draft",
  archived: "Archived",
  deleted: "Deleted",
};

const VISIBILITY_LABELS: Record<string, string> = {
  PUBLIC: "Public",
  INTIMATE: "Intimate",
  RITUAL: "Ritual",
};

const CONTENT_MODE_LABELS: Record<string, string> = {
  HUMAN: "Human",
  CO_CREATION: "Co-creation",
  AI: "AI",
};

function contentPreview(html: string, maxLen = 80): string {
  const plain = html.replace(/<[^>]*>/g, "").trim();
  return plain.length > maxLen ? plain.slice(0, maxLen) + "…" : plain;
}

function publishedIso(publishedAt: Date | string): string {
  return typeof publishedAt === "string"
    ? publishedAt
    : publishedAt.toISOString();
}

export function ContentList({ posts }: { posts: Post[] }) {
  if (posts.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-tertiary)]">
        No posts yet.{" "}
        <Link
          href="/studio/content/new"
          className="text-[var(--color-accent)] hover:underline"
        >
          Create your first post.
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="mb-6 flex gap-4 border-b border-[var(--color-border-subtle)] pb-4 text-sm text-[var(--color-text-tertiary)]">
        <span>All ({posts.length})</span>
        <span>{posts.filter((p) => p.status === "published").length} published</span>
        <span>{posts.filter((p) => p.status === "scheduled").length} scheduled</span>
        <span>{posts.filter((p) => p.status === "archived").length} archived</span>
      </div>

      {posts.map((post) => (
        <Link
          key={post.id}
          href={`/studio/content/${post.id}`}
          className="block rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-4 transition-colors hover:bg-[var(--color-surface-overlay)]"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="min-w-0 truncate text-sm text-[var(--color-text-primary)]">
              {contentPreview(post.content)}
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs text-[var(--color-text-tertiary)]">
                {VISIBILITY_LABELS[post.visibility] ?? post.visibility}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  post.status === "published"
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                    : post.status === "scheduled"
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                      : "bg-[var(--color-surface-overlay)] text-[var(--color-text-tertiary)]"
                }`}
              >
                {STATUS_LABELS[post.status] ?? post.status}
              </span>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-4 text-xs text-[var(--color-text-tertiary)]">
            <span>{formatRelativeTime(publishedIso(post.publishedAt))}</span>
            {post.resonanceCount > 0 && (
              <span>{post.resonanceCount} resonances</span>
            )}
            {post.anchorCount > 0 && <span>{post.anchorCount} anchors</span>}
            <span>
              {CONTENT_MODE_LABELS[post.contentMode] ?? post.contentMode}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
