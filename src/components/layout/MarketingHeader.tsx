"use client";

import Link from "next/link";
import { useState } from "react";
import type { HeaderUser } from "./Header";

interface Props {
  user: HeaderUser | null;
}

export function MarketingHeader({ user }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const authedLinks = [
    { href: "/signal", label: "Feed" },
    { href: "/studio/content/new", label: "Compose" },
    { href: "/pricing", label: "Pricing" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border-default)] bg-[var(--color-surface-base)]">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
        <Link
          href="/"
          className="font-display text-lg font-medium text-[var(--color-text-primary)]"
        >
          Bohemian Thrills
        </Link>

        {user ? (
          <>
            <nav className="hidden md:flex md:items-center md:gap-6">
              {authedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="hidden items-center gap-3 md:flex">
              <details className="relative">
                <summary className="cursor-pointer list-none font-mono text-sm text-[var(--color-text-primary)] marker:hidden [&::-webkit-details-marker]:hidden">
                  @{user.username}{" "}
                  <span className="text-[var(--color-text-tertiary)]">▾</span>
                </summary>
                <div className="absolute right-0 mt-2 min-w-[10rem] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] py-1 shadow-lg">
                  <Link
                    href={`/${user.username}`}
                    className="block px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                  >
                    Profile
                  </Link>
                  <Link
                    href="/settings/profile"
                    className="block px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                  >
                    Settings
                  </Link>
                  <form
                    action="/sign-out"
                    method="POST"
                    className="border-t border-[var(--color-border-subtle)]"
                  >
                    <button
                      type="submit"
                      className="w-full px-3 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-overlay)] hover:text-[var(--color-text-primary)]"
                    >
                      Sign out
                    </button>
                  </form>
                </div>
              </details>
            </div>
          </>
        ) : (
          <div className="hidden md:flex md:items-center md:gap-4">
            <Link
              href="/pricing"
              className="text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Pricing
            </Link>
            <Link
              href="/sign-in"
              className="rounded-[var(--radius-md)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-overlay)]"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-inverse)] transition-opacity hover:opacity-90"
            >
              Sign Up
            </Link>
          </div>
        )}

        <button
          type="button"
          className="p-2 text-[var(--color-text-primary)] md:hidden"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3 md:hidden">
          {user ? (
            <>
              {authedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="block py-2 text-[var(--color-text-secondary)]"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href={`/${user.username}`}
                className="block py-2 text-[var(--color-text-secondary)]"
                onClick={() => setMobileOpen(false)}
              >
                Profile
              </Link>
              <Link
                href="/settings/profile"
                className="block py-2 text-[var(--color-text-secondary)]"
                onClick={() => setMobileOpen(false)}
              >
                Settings
              </Link>
              <form action="/sign-out" method="POST" className="mt-2">
                <button
                  type="submit"
                  className="rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-overlay)]"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                href="/pricing"
                className="py-2 text-[var(--color-text-secondary)]"
                onClick={() => setMobileOpen(false)}
              >
                Pricing
              </Link>
              <Link
                href="/sign-in"
                onClick={() => setMobileOpen(false)}
                className="rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-overlay)]"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                onClick={() => setMobileOpen(false)}
                className="rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 py-2 text-sm font-medium text-[var(--color-text-inverse)]"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
