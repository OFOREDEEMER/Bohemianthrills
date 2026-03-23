"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";

export function FeedComposerBar() {
  return (
    <Link
      href="/studio/content/new"
      className="mb-6 flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3 text-left transition-[var(--transition-base)] hover:border-[var(--color-border-strong)]"
    >
      <Avatar src={null} alt="" size="md" fallback="+" />
      <span className="text-[var(--color-text-tertiary)]">
        What signal are you sending today?
      </span>
    </Link>
  );
}
