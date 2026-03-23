"use client";

import { useRouter } from "next/navigation";
import { useTransition, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { IntegrityBadge } from "./IntegrityBadge";
import type { FeedPostMock } from "@/types/feed";
import { ContentMode } from "@/types/social";
import { formatRelativeTime } from "@/lib/relative-time";
import {
  toggleAttunement,
  toggleInteraction,
} from "@/app/actions/interactions";

function WaveIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 12c2-4 4-6 9-6s7 2 9 6c-2 4-4 6-9 6s-7-2-9-6z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function AttuneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle
        cx="12"
        cy="12"
        r="7"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12 8v8M8 12h8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AmplifyIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AnchorIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 5v14M8 10h8M9 21h6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const MODE_LABEL: Record<ContentMode, string> = {
  [ContentMode.HUMAN]: "Human",
  [ContentMode.CO_CREATION]: "Co-Creation",
  [ContentMode.AI]: "AI",
};

export interface FeedPostProps {
  post: FeedPostMock;
  /** When true (e.g. homepage mock), interactions navigate to sign-up instead of server actions */
  demoMode?: boolean;
  viewerId?: string | null;
  /** Viewer is attuned to this post’s author */
  isAttuned?: boolean;
}

export function FeedPost({
  post,
  demoMode = false,
  viewerId = null,
  isAttuned = false,
}: FeedPostProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [modeOpen, setModeOpen] = useState(false);

  const truncated =
    post.postType === "LONG_FORM" && post.body.length > 300
      ? `${post.body.slice(0, 300)}…`
      : post.body;
  const showReadMore = post.postType === "LONG_FORM" && post.body.length > 300;

  const countClass = (n: number) =>
    n > 0
      ? "text-[var(--color-text-secondary)]"
      : "text-[var(--color-text-tertiary)]";

  const goSignup = () => router.push("/sign-up");
  const goSignin = () => router.push("/sign-in");

  const runOrAuth = (fn: () => Promise<unknown>) => {
    if (demoMode) {
      goSignup();
      return;
    }
    if (!viewerId) {
      goSignin();
      return;
    }
    startTransition(() => {
      void fn().then(() => router.refresh());
    });
  };

  const attuneLabel = `Attune @${post.handle}`;

  return (
    <article className="border-b border-[var(--color-border-default)] py-5">
      <div className="flex gap-3">
        <Avatar
          src={post.avatarUrl}
          alt={post.authorName}
          size="md"
          fallback={post.authorName[0]}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[var(--color-text-primary)]">
              {post.authorName}
            </span>
            <span className="font-mono text-sm text-[var(--color-text-tertiary)]">
              @{post.handle}
            </span>
            <IntegrityBadge band={post.integrityBand} />
            <button
              type="button"
              className="rounded border border-[var(--color-border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-tertiary)]"
              onClick={() => setModeOpen((o) => !o)}
              aria-expanded={modeOpen}
              aria-label={`Authenticity: ${MODE_LABEL[post.contentMode]}`}
            >
              {MODE_LABEL[post.contentMode]}
            </button>
          </div>
          {modeOpen && (
            <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
              How this post was authored — expand for lineage in v2.
            </p>
          )}
          <p className="mt-2 whitespace-pre-wrap text-[var(--color-text-primary)]">
            {truncated}
          </p>
          {showReadMore && (
            <button
              type="button"
              className="mt-1 text-sm text-[var(--color-brand-primary)] hover:underline"
            >
              Read more
            </button>
          )}
          <p className="mt-2 font-mono text-xs text-[var(--color-text-tertiary)]">
            {formatRelativeTime(post.createdAt)}
          </p>

          <div className="mt-4 flex flex-wrap gap-4 sm:gap-6">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                runOrAuth(() => toggleInteraction(post.id, "RESONATE"))
              }
              className={`flex items-center gap-1.5 text-sm ${countClass(post.resonateCount)}`}
              aria-label={`Resonate, ${post.resonateCount}`}
            >
              <WaveIcon />
              <span>Resonate</span>
              <span className="font-mono tabular-nums">{post.resonateCount}</span>
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                runOrAuth(() => toggleInteraction(post.id, "AMPLIFY"))
              }
              className={`flex items-center gap-1.5 text-sm ${countClass(post.amplifyCount)}`}
              aria-label={`Amplify, ${post.amplifyCount}`}
            >
              <AmplifyIcon />
              <span>Amplify</span>
              <span className="font-mono tabular-nums">{post.amplifyCount}</span>
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                runOrAuth(() => toggleInteraction(post.id, "ANCHOR"))
              }
              className={`flex items-center gap-1.5 text-sm ${countClass(post.anchorCount)}`}
              aria-label={`Anchor, ${post.anchorCount}`}
            >
              <AnchorIcon />
              <span>Anchor</span>
              <span className="font-mono tabular-nums">{post.anchorCount}</span>
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                runOrAuth(() => toggleAttunement(post.authorId, post.handle))
              }
              className={`flex min-w-0 items-center gap-1.5 text-sm ${
                isAttuned
                  ? "text-[var(--color-text-secondary)]"
                  : "text-[var(--color-text-tertiary)]"
              }`}
              aria-pressed={isAttuned}
              aria-label={attuneLabel}
            >
              <AttuneIcon />
              <span className="truncate">{attuneLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
