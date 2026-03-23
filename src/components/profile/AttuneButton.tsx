"use client";

import { useState } from "react";

type Props = {
  creatorId: string;
  creatorHandle: string;
  viewerId: string | null;
  initialAttuned: boolean;
};

export function AttuneButton({
  creatorId,
  creatorHandle: _creatorHandle,
  viewerId,
  initialAttuned,
}: Props) {
  const [attuned, setAttuned] = useState(initialAttuned);
  const [pending, setPending] = useState(false);
  const [requestSent, setRequestSent] = useState(false);

  if (!viewerId) {
    return (
      <a
        href="/sign-in"
        className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-sm text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-raised)]"
      >
        Attune
      </a>
    );
  }

  if (viewerId === creatorId) return null;

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      if (attuned) {
        const res = await fetch("/api/attunements", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId }),
        });
        if (res.ok) setAttuned(false);
      } else {
        const res = await fetch("/api/attunements", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId }),
        });
        const data = (await res.json()) as {
          status?: string;
          error?: string;
        };
        if (data.status === "attuned") {
          setAttuned(true);
        } else if (data.status === "pending") {
          setRequestSent(true);
        }
      }
    } finally {
      setPending(false);
    }
  }

  if (requestSent) {
    return (
      <span className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 py-1.5 text-sm text-[var(--color-text-tertiary)]">
        Requested
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      className={`rounded-[var(--radius-md)] border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
        attuned
          ? "border-[var(--color-border-default)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-surface-raised)]"
          : "border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)]/5"
      }`}
    >
      {attuned ? "Attuned" : "Attune"}
    </button>
  );
}
