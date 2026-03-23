"use client";

import { useState } from "react";
import { sanitizePostHtml } from "@/lib/sanitize-html";
import { formatRelativeTime } from "@/lib/relative-time";
import { SoulLedgerTimeline } from "./SoulLedgerTimeline";

type Post = {
  id: string;
  content: string;
  publishedAt: Date | string;
  resonanceCount: number;
};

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
  userId: string;
  posts: Post[];
  ledgerEntries: LedgerEntry[];
  canSeeLedger: boolean;
  isOwner: boolean;
};

type Tab = "posts" | "ledger";

function publishedIso(publishedAt: Date | string): string {
  return typeof publishedAt === "string"
    ? publishedAt
    : publishedAt.toISOString();
}

export function ProfileTabs({
  userId: _userId,
  posts,
  ledgerEntries,
  canSeeLedger,
  isOwner,
}: Props) {
  const [tab, setTab] = useState<Tab>("posts");

  return (
    <div className="mt-6">
      <div className="flex gap-6 border-b border-[var(--color-border-subtle)]">
        <TabButton active={tab === "posts"} onClick={() => setTab("posts")}>
          Posts
        </TabButton>
        {canSeeLedger && (
          <TabButton
            active={tab === "ledger"}
            onClick={() => setTab("ledger")}
          >
            Integrity record
          </TabButton>
        )}
      </div>

      <div className="mt-6">
        {tab === "posts" && (
          <div className="space-y-6">
            {posts.length === 0 && (
              <p className="text-sm text-[var(--color-text-tertiary)]">
                No public posts yet.
              </p>
            )}
            {posts.map((post) => (
              <article
                key={post.id}
                className="border-b border-[var(--color-border-subtle)] pb-6"
              >
                <div
                  className="prose prose-sm max-w-none text-[var(--color-text-primary)]"
                  dangerouslySetInnerHTML={{
                    __html: sanitizePostHtml(post.content),
                  }}
                />
                <div className="mt-2 flex items-center gap-4">
                  <p className="font-mono text-xs text-[var(--color-text-tertiary)]">
                    {formatRelativeTime(publishedIso(post.publishedAt))}
                  </p>
                  {post.resonanceCount > 0 && (
                    <p className="font-mono text-xs text-[var(--color-text-tertiary)]">
                      {post.resonanceCount} resonances
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === "ledger" && canSeeLedger && (
          <SoulLedgerTimeline entries={ledgerEntries} isOwner={isOwner} />
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border-b-2 pb-3 text-sm font-medium transition-colors ${
        active
          ? "border-[var(--color-text-primary)] text-[var(--color-text-primary)]"
          : "border-transparent text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
      }`}
    >
      {children}
    </button>
  );
}
