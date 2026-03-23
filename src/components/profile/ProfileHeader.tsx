"use client";

import { useState } from "react";
import Link from "next/link";
import { AttuneButton } from "./AttuneButton";
import { BlockUserButton } from "@/components/social/BlockUserButton";
import { CoherenceBadge } from "@/components/studio/CoherenceBadge";

type SocialLink = {
  platform: string;
  url: string;
  displayLabel?: string;
};

type Props = {
  user: {
    id: string;
    username: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    socialLinks: SocialLink[] | null;
    followerCount: number;
    postCount: number;
    creatorType: string | null;
  };
  isOwner: boolean;
  scoreBand: string | null;
  attuned: boolean;
  viewerId: string | null;
};

export function ProfileHeader({
  user,
  isOwner,
  scoreBand,
  attuned,
  viewerId,
}: Props) {
  const [linksOpen, setLinksOpen] = useState(false);
  const links = user.socialLinks ?? [];

  return (
    <div className="-mt-10 border-b border-[var(--color-border-subtle)] pb-6">
      <div className="flex items-end justify-between">
        <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-[var(--color-surface-base)] bg-[var(--color-surface-raised)]">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-display text-2xl text-[var(--color-text-tertiary)]">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="mb-1 flex items-center gap-2">
          {isOwner && (
            <Link
              href="/settings/profile"
              className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-raised)]"
            >
              Edit profile
            </Link>
          )}
          <AttuneButton
            creatorId={user.id}
            creatorHandle={user.username}
            viewerId={viewerId}
            initialAttuned={attuned}
          />
          {!isOwner && viewerId && <BlockUserButton targetUserId={user.id} />}
        </div>
      </div>

      <div className="mt-3">
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          {user.displayName}
        </h1>
        <p className="font-mono text-sm text-[var(--color-text-tertiary)]">
          @{user.username}
        </p>
      </div>

      {user.bio && (
        <p className="mt-3 leading-relaxed text-[var(--color-text-secondary)]">
          {user.bio}
        </p>
      )}

      <div className="mt-3 flex items-center gap-4 text-sm text-[var(--color-text-tertiary)]">
        <span>{user.postCount.toLocaleString()} posts</span>
        <span>{user.followerCount.toLocaleString()} attuned</span>
      </div>

      {scoreBand && scoreBand !== "unscored" && (
        <div className="mt-3">
          <CoherenceBadge band={scoreBand} size="sm" />
        </div>
      )}

      {links.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setLinksOpen((o) => !o)}
            className="text-sm text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-secondary)]"
          >
            {linksOpen ? "Hide links ↑" : `Links (${links.length}) ↓`}
          </button>
          {linksOpen && (
            <div className="mt-2 flex flex-wrap gap-2">
              {links.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[var(--color-border-default)] px-3 py-1 text-xs text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-raised)]"
                >
                  {link.displayLabel ?? link.platform}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
