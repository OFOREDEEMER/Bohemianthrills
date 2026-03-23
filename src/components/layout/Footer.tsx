"use client";

import Link from "next/link";

const links = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border-default)] bg-[var(--color-surface-raised)]">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-wrap justify-center gap-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
            >
              {link.label}
            </Link>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-[var(--color-text-tertiary)]">
          © {new Date().getFullYear()} Bohemian Thrills. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
