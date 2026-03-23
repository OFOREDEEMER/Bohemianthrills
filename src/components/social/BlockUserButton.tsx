"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BlockUserButton({ targetUserId }: { targetUserId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function block() {
    if (pending) return;
    if (!confirm("Block this user? They won't be notified.")) return;
    setPending(true);
    try {
      const res = await fetch("/api/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      disabled={pending}
      onClick={block}
      className="text-xs text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-secondary)] disabled:opacity-50"
    >
      Block
    </button>
  );
}
