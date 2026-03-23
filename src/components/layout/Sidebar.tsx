"use client";

import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { HeaderUser } from "./Header";

interface Props {
  user: HeaderUser | null;
}

export function Sidebar({ user }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const profileHref = user ? `/${user.username}` : "/sign-in";

  const links = [
    { href: "/signal", label: "Feed" },
    { href: "/studio/content/new", label: "Compose" },
    { href: "/explore", label: "Explore" },
    { href: profileHref, label: "Profile" },
  ];

  return (
    <aside
      className={`hidden border-r border-[var(--color-border-default)] bg-[var(--color-surface-raised)] transition-[width] lg:block ${
        collapsed ? "w-16" : "w-56"
      }`}
    >
      <div className="flex h-full flex-col">
        <button
          type="button"
          className="border-b border-[var(--color-border-default)] p-3 text-left text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? "→" : "←"}
        </button>
        <nav className="flex-1 space-y-1 p-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="block rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-interactive)] hover:text-[var(--color-text-primary)]"
            >
              {collapsed ? link.label.slice(0, 1) : link.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-[var(--color-border-default)] p-3">
          <Link
            href={profileHref}
            className="flex items-center gap-2 rounded-[var(--radius-md)] hover:bg-[var(--color-surface-overlay)]"
          >
            <Avatar
              src={null}
              alt={user?.displayName ?? "Profile"}
              size="sm"
              fallback={user?.displayName?.[0] ?? "?"}
            />
            {!collapsed && (
              <span className="truncate text-sm text-[var(--color-text-tertiary)]">
                {user ? `@${user.username}` : "Sign in"}
              </span>
            )}
          </Link>
        </div>
      </div>
    </aside>
  );
}
