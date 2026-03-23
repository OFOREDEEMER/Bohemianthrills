"use client";

import Link from "next/link";
import type { HeaderUser } from "./Header";

interface Props {
  user: HeaderUser | null;
}

export function MobileNav({ user }: Props) {
  const profileHref = user ? `/${user.username}` : "/sign-in";

  const items = [
    { href: "/signal", label: "Feed", icon: "📋" },
    { href: "/studio/content/new", label: "Compose", icon: "✎" },
    { href: "/explore", label: "Explore", icon: "◇" },
    { href: profileHref, label: "Profile", icon: "👤" },
  ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[var(--color-border-default)] bg-[var(--color-surface-base)] py-2 lg:hidden"
      aria-label="Mobile navigation"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        >
          <span className="text-lg" aria-hidden>
            {item.icon}
          </span>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
