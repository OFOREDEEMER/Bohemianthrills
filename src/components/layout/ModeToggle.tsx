"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ModeToggle() {
  const pathname = usePathname();
  const studioActive =
    pathname.startsWith("/studio") || pathname.startsWith("/settings");

  return (
    <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-0.5 text-xs font-medium">
      <Link
        href="/signal"
        className={`rounded-[var(--radius-sm)] px-3 py-1.5 transition-colors ${
          !studioActive
            ? "bg-[var(--color-surface-raised)] text-[var(--color-text-primary)] shadow-sm"
            : "text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
        }`}
      >
        Signal
      </Link>
      <Link
        href="/studio"
        className={`rounded-[var(--radius-sm)] px-3 py-1.5 transition-colors ${
          studioActive
            ? "bg-[var(--color-surface-raised)] text-[var(--color-text-primary)] shadow-sm"
            : "text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
        }`}
      >
        Studio
      </Link>
    </div>
  );
}
