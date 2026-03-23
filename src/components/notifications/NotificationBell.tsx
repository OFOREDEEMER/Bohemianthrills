"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = {
  initialCount?: number;
};

export function NotificationBell({ initialCount = 0 }: Props) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/notifications/count");
        if (res.ok) {
          const data = (await res.json()) as { count?: number };
          setCount(data.count ?? 0);
        }
      } catch {
        /* ignore */
      }
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Link
      href="/notifications"
      aria-label={
        count > 0 ? `${count} unread notifications` : "Notifications"
      }
      className="relative inline-flex items-center justify-center text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-primary)]"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--color-accent)] text-[10px] font-bold text-white">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
