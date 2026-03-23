"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import type { HeaderUser } from "@/components/layout/Header";
import { CREATOR_TYPE_LABELS } from "@/lib/creator-type";
import type { CreatorType } from "@/lib/creator-type";

interface Props {
  user: HeaderUser | null;
  creatorType: string | null;
  workspaces: Array<{ id: string; name: string; isActive: boolean }>;
}

const NAV_ITEMS = [
  { label: "Studio", href: "/studio" },
  { label: "Score", href: "/studio/score" },
  { label: "Content", href: "/studio/content" },
  { label: "Drafts", href: "/studio/content/drafts" },
  { label: "Analytics", href: "/studio/analytics" },
  { label: "Soul Ledger", href: "/studio/soul-ledger" },
];

const SETTINGS_LINKS = [
  { label: "Settings hub", href: "/settings" },
  { label: "Profile", href: "/settings/profile" },
  { label: "Account", href: "/settings/account" },
  { label: "Billing", href: "/settings/billing" },
  { label: "Privacy", href: "/settings/privacy" },
  { label: "Notifications", href: "/settings/notifications" },
  { label: "Connected platforms", href: "/settings/connected-platforms" },
  { label: "Your data", href: "/settings/data" },
];

const TYPE_NAV_EXTRAS: Record<
  string,
  Array<{ href: string; label: string }>
> = {
  builder: [{ href: "/studio/content/new?mode=project", label: "New project post" }],
  visual_artist: [
    {
      href: "/studio/content/new?mode=portfolio",
      label: "New portfolio post",
    },
  ],
  musician: [
    { href: "/studio/content/new?mode=audio", label: "New audio post" },
  ],
  filmmaker: [
    { href: "/studio/content/new?mode=video", label: "New video post" },
  ],
  educator: [
    { href: "/studio/content/new?mode=guide", label: "New guide" },
  ],
};

function CreatorTypeSwitcher({ currentType }: { currentType: string | null }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const resolvedType =
    currentType && currentType in CREATOR_TYPE_LABELS
      ? (currentType as CreatorType)
      : null;

  const label = resolvedType ? CREATOR_TYPE_LABELS[resolvedType] : "Set creator type";

  async function select(type: CreatorType) {
    setPending(true);
    try {
      const res = await fetch("/api/creator-type", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });

      if (res.ok) {
        // Reload to update adaptive nav from the server.
        window.location.reload();
        return;
      }
    } finally {
      setPending(false);
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={pending}
        className="w-full text-left px-3 py-2 text-xs text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)] transition-colors"
      >
        ◈ {label}
      </button>
      {open && (
        <div className="absolute bottom-full left-0 mb-1 w-64 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-base)] shadow-lg z-50 py-1">
          {(Object.entries(CREATOR_TYPE_LABELS) as [CreatorType, string][]).map(
            ([type, typeLabel]) => (
              <button
                key={type}
                onClick={() => select(type)}
                className={`w-full text-left px-4 py-2.5 text-sm hover:bg-[var(--color-surface-raised)] transition-colors ${
                  resolvedType === type
                    ? "text-[var(--color-accent)]"
                    : "text-[var(--color-text-primary)]"
                }`}
              >
                {typeLabel}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function StudioNav({ user, creatorType, workspaces }: Props) {
  const pathname = usePathname();
  const profileHref = user ? `/${user.username}` : "/sign-in";

  const activeWorkspaceId =
    workspaces.find((w) => w.isActive)?.id ?? null;

  const [activeId, setActiveId] = useState<string | null>(activeWorkspaceId);

  // Keep local stub selection aligned with server-derived active workspace.
  useEffect(() => {
    setActiveId(activeWorkspaceId);
  }, [activeWorkspaceId]);

  return (
    <aside className="hidden w-56 shrink-0 border-r border-[var(--color-border-default)] bg-[var(--color-surface-raised)] lg:block">
      <nav className="flex h-full flex-col p-3">
        <p className="px-3 pb-2 font-mono text-xs uppercase tracking-widest text-[var(--color-text-tertiary)]">
          Studio
        </p>
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/studio"
                ? pathname === "/studio"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-[var(--radius-md)] px-3 py-2 text-sm ${
                  active
                    ? "bg-[var(--color-surface-interactive)] text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {creatorType &&
            TYPE_NAV_EXTRAS[creatorType]?.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-[var(--radius-md)] px-3 py-2 text-xs ${
                    active
                      ? "bg-[var(--color-surface-interactive)] text-[var(--color-text-primary)]"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
        </div>

        <div className="mt-2">
          <CreatorTypeSwitcher currentType={creatorType} />
        </div>

        <div className="mt-4">
          <p className="px-3 pb-2 font-mono text-xs uppercase tracking-widest text-[var(--color-text-tertiary)]">
            Workspaces
          </p>

          <div className="space-y-1 px-1">
            {workspaces.length === 0 ? (
              <p className="px-2 pb-1 text-xs text-[var(--color-text-tertiary)]">
                No workspaces yet
              </p>
            ) : (
              workspaces.map((ws) => {
                const isActive = activeId === ws.id;

                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => setActiveId(ws.id)}
                    className={`w-full rounded-[var(--radius-md)] px-3 py-2 text-left text-xs ${
                      isActive
                        ? "bg-[var(--color-surface-interactive)] text-[var(--color-text-primary)]"
                        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {isActive ? "◈ " : ""}
                    {ws.name}
                  </button>
                );
              })
            )}
          </div>

          <div className="px-1 pt-2">
            <Link
              href="/settings"
              className="block rounded-[var(--radius-md)] px-3 py-2 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
            >
              Manage workspaces
            </Link>
          </div>
        </div>

        <p className="mt-6 px-3 pb-2 font-mono text-xs uppercase tracking-widest text-[var(--color-text-tertiary)]">
          Settings
        </p>
        <div className="space-y-1">
          {SETTINGS_LINKS.map((item) => {
            const active =
              item.href === "/settings"
                ? pathname === "/settings"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block rounded-[var(--radius-md)] px-3 py-2 text-sm ${
                  active
                    ? "bg-[var(--color-surface-interactive)] text-[var(--color-text-primary)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-auto border-t border-[var(--color-border-default)] pt-3">
          <Link
            href={profileHref}
            className="flex items-center gap-2 rounded-[var(--radius-md)] px-3 py-2 hover:bg-[var(--color-surface-overlay)]"
          >
            <Avatar
              src={null}
              alt={user?.displayName ?? "Profile"}
              size="sm"
              fallback={user?.displayName?.[0] ?? "?"}
            />
            <span className="truncate text-sm text-[var(--color-text-tertiary)]">
              {user ? `@${user.username}` : "Sign in"}
            </span>
          </Link>
        </div>
      </nav>
    </aside>
  );
}
