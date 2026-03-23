import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { sanitizePostHtml } from "@/lib/sanitize-html";
import { formatRelativeTime } from "@/lib/relative-time";
import type { FeedPostWithAuthor } from "@/lib/feed-queries";
import { InteractionBar } from "./InteractionBar";
import { AttuneButton } from "@/components/profile/AttuneButton";
import { BlockUserButton } from "@/components/social/BlockUserButton";

interface Props {
  row: FeedPostWithAuthor;
  viewerId: string | null;
  interactionKeys: Set<string>;
  isAttunedToAuthor: boolean;
}

function modeBadge(mode: string) {
  if (mode === "CO_CREATION") {
    return (
      <span className="rounded border border-[var(--color-border-default)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-tertiary)]">
        Co-created
      </span>
    );
  }
  if (mode === "AI") {
    return (
      <span className="rounded border border-[var(--color-border-brand)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--color-text-brand)]">
        AI
      </span>
    );
  }
  return null;
}

function visibilityIcon(v: string) {
  if (v === "INTIMATE") {
    return (
      <span title="Intimate" aria-label="Intimate visibility">
        🔒
      </span>
    );
  }
  if (v === "RITUAL") {
    return (
      <span title="Ritual" aria-label="Ritual visibility">
        🔥
      </span>
    );
  }
  return null;
}

export function PostCard({
  row,
  viewerId,
  interactionKeys,
  isAttunedToAuthor,
}: Props) {
  const { post, author } = row;
  const safe = sanitizePostHtml(post.content);
  const i = (t: string) => interactionKeys.has(`${post.id}:${t}`);
  const isOwnPost = Boolean(viewerId && viewerId === author.id);

  return (
    <article className="border-b border-[var(--color-border-default)] py-5">
      <div className="flex gap-3">
        <Link
          href={`/${author.username}`}
          className="shrink-0"
          aria-label={`${author.displayName} profile`}
        >
          <Avatar
            src={author.avatarUrl}
            alt={author.displayName}
            size="md"
            fallback={author.displayName[0] ?? "?"}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${author.username}`}
              className="font-medium text-[var(--color-text-primary)] hover:underline"
            >
              {author.displayName}
            </Link>
            <Link
              href={`/${author.username}`}
              className="font-mono text-sm text-[var(--color-text-tertiary)] hover:underline"
            >
              @{author.username}
            </Link>
            {modeBadge(post.contentMode)}
            <span className="text-sm">{visibilityIcon(post.visibility)}</span>
          </div>
          <div
            className="mt-2 text-[var(--color-text-primary)] [&_a]:text-[var(--color-brand-primary)]"
            dangerouslySetInnerHTML={{ __html: safe }}
          />
          <p className="mt-2 font-mono text-xs text-[var(--color-text-tertiary)]">
            {formatRelativeTime(post.publishedAt.toISOString())}
          </p>
          <InteractionBar
            postId={post.id}
            initialCounts={{
              resonance: post.resonanceCount,
              amplify: post.amplifyCount,
              anchor: post.anchorCount,
            }}
            initialStates={{
              resonated: i("RESONATE"),
              amplified: i("AMPLIFY"),
              anchored: i("ANCHOR"),
            }}
            viewerId={viewerId}
            isOwnPost={isOwnPost}
          />
          {viewerId && viewerId !== author.id && (
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[var(--color-border-subtle)] pt-3">
              <AttuneButton
                creatorId={author.id}
                creatorHandle={author.username}
                viewerId={viewerId}
                initialAttuned={isAttunedToAuthor}
              />
              <BlockUserButton targetUserId={author.id} />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
