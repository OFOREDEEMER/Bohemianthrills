import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import Link from "next/link";

const SETTINGS_SECTIONS = [
  {
    href: "/settings/profile",
    label: "Profile",
    description: "Display name, bio, avatar, social links",
  },
  {
    href: "/settings/account",
    label: "Account",
    description: "Email, password, account deletion",
  },
  {
    href: "/settings/billing",
    label: "Billing",
    description: "Plan, credits, usage, and subscription management",
  },
  {
    href: "/settings/privacy",
    label: "Privacy",
    description: "Content protection, search indexing, visibility",
  },
  {
    href: "/settings/notifications",
    label: "Notifications",
    description: "Email and notification preferences",
  },
  {
    href: "/settings/connected-platforms",
    label: "Connected platforms",
    description: "Link external accounts",
  },
  {
    href: "/settings/data",
    label: "Your data",
    description: "Export everything — posts, ledger, analytics",
  },
];

export default async function SettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-8 text-2xl text-[var(--color-text-primary)]">
        Settings
      </h1>
      <div className="space-y-2">
        {SETTINGS_SECTIONS.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="block rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-4 transition-colors hover:bg-[var(--color-surface-overlay)]"
          >
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              {section.label}
            </p>
            <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
              {section.description}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
