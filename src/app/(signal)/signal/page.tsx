import Link from "next/link";
import { redirect } from "next/navigation";
import { PostCard } from "@/components/feed/PostCard";
import { getSession } from "@/lib/auth/session";
import {
  getAttunedCreatorIds,
  getFeedPage,
  getViewerInteractionKeys,
} from "@/lib/feed-queries";

interface Props {
  searchParams: { cursor?: string };
}

export default async function SignalFeedPage({ searchParams }: Props) {
  const { user, session } = await getSession();
  if (!user || !session) {
    redirect("/sign-in");
  }

  const cursor = searchParams.cursor ?? null;
  const { rows, nextCursor } = await getFeedPage({
    viewerId: user.id,
    cursor,
    limit: 20,
  });

  const postIds = rows.map((r) => r.post.id);
  const interactionKeys = await getViewerInteractionKeys(user.id, postIds);
  const attunedCreatorIds = new Set(await getAttunedCreatorIds(user.id));

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Signal
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-tertiary)]">
        Signals from creators you&apos;re attuned to — newest first.
      </p>

      <div className="mt-8">
        {rows.length === 0 && (
          <p className="text-sm text-[var(--color-text-secondary)]">
            No posts yet. Attune to creators or publish your first signal from{" "}
            <Link
              href="/studio/content/new"
              className="text-[var(--color-brand-primary)] hover:underline"
            >
              Compose
            </Link>
            .
          </p>
        )}
        {rows.map((row) => (
          <PostCard
            key={row.post.id}
            row={row}
            viewerId={user.id}
            interactionKeys={interactionKeys}
            isAttunedToAuthor={attunedCreatorIds.has(row.author.id)}
          />
        ))}
      </div>

      {nextCursor && (
        <div className="mt-8 flex justify-center">
          <Link
            href={`/signal?cursor=${encodeURIComponent(nextCursor)}`}
            className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-overlay)]"
          >
            Load more
          </Link>
        </div>
      )}
    </div>
  );
}
