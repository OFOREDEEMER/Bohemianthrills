"use client";

import Link from "next/link";
import { FeedPost } from "@/components/feed/FeedPost";
import { FeedComposerBar } from "@/components/feed/FeedComposerBar";
import { AttunementTierControl } from "@/components/feed/AttunementTierControl";
import { MOCK_FEED_POSTS } from "@/lib/mock-feed";

const PREVIEW = MOCK_FEED_POSTS.slice(0, 3);

export function HomePage({ viewerId }: { viewerId: string | null }) {
  return (
    <div className="min-w-0">
      <section className="border-b border-[var(--color-border-default)] bg-[#0b0b0e] px-4 py-20 text-center md:py-28">
        <p className="font-display text-2xl text-white/95 md:text-4xl">
          Other platforms own your signal.
        </p>
        <p className="mt-6 font-display text-2xl text-white md:text-4xl">
          This one doesn&apos;t.
        </p>
      </section>

      <section className="relative border-b border-[var(--color-border-default)] bg-[var(--color-surface-base)] px-4 py-6 md:py-10">
        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-8 text-center">
            <h2 className="font-display text-3xl text-[var(--color-text-primary)] md:text-4xl">
              The Creator Economy OS
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-lg text-[var(--color-text-secondary)]">
              Your signal. Your community. No algorithm between you.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/sign-up"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-8 py-3 font-medium text-[var(--color-text-inverse)] hover:opacity-90"
              >
                Send your first signal
              </Link>
              <Link
                href="/about"
                className="text-sm font-medium text-[var(--color-text-secondary)] underline-offset-4 hover:text-[var(--color-text-primary)] hover:underline"
              >
                See how it works
              </Link>
            </div>
          </div>

          <div className="mt-4 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] p-4 shadow-[var(--shadow-md)] md:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-3 text-sm">
              <span className="font-display text-[var(--color-text-primary)]">
                Bohemian Thrills
              </span>
              <div className="flex gap-4 font-mono text-xs text-[var(--color-text-tertiary)]">
                <span>Feed</span>
                <span>Compose</span>
                <span>Explore</span>
              </div>
            </div>
            <FeedComposerBar />
            {PREVIEW[0] && (
              <div className="mb-4 mt-4">
                <AttunementTierControl
                  creatorId={PREVIEW[0].authorId}
                  creatorLabel={PREVIEW[0].handle}
                />
              </div>
            )}
            <div className="divide-y divide-[var(--color-border-subtle)]">
              {PREVIEW.map((post) => (
                <FeedPost
                  key={post.id}
                  post={post}
                  demoMode
                  viewerId={viewerId}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 text-center md:py-28">
        <p className="font-display text-lg leading-relaxed text-[var(--color-text-primary)] md:text-xl">
          Resonate with what matters. Amplify what deserves to spread. Anchor
          what you want to keep.
        </p>
        <p className="mt-10 font-display text-lg leading-relaxed text-[var(--color-text-primary)] md:text-xl">
          Your feed is built from the creators you choose to attune to — not
          from what an algorithm decided you should see.
        </p>
        <p className="mt-10 font-mono text-sm leading-relaxed text-[var(--color-text-secondary)] md:text-base">
          HUMAN · CO_CREATION · AI — every signal stamped with how it was made.
        </p>
      </section>

      <section className="border-t border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-16 text-center">
        <p className="font-display text-2xl text-[var(--color-text-primary)]">
          Ready to send signal?
        </p>
        <Link
          href="/sign-up"
          className="mt-8 inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-10 py-3 font-medium text-[var(--color-text-inverse)] hover:opacity-90"
        >
          Join Bohemian Thrills
        </Link>
      </section>
    </div>
  );
}
