"use client";

import { useFormStatus } from "react-dom";
import { disconnectPlatform } from "@/app/(studio)/settings/connected-platforms/actions";

type PlatformRow = {
  id: string;
  userId: string;
  platform:
    | "instagram"
    | "tiktok"
    | "youtube"
    | "x"
    | "twitch"
    | "patreon"
    | "substack"
    | "linkedin";
  platformHandle: string | null;
  isVerified: boolean;
  signalImported: boolean;
  connectedAt: Date;
};

type Props = {
  platforms: PlatformRow[];
};

const ALL_PLATFORMS: PlatformRow["platform"][] = [
  "instagram",
  "tiktok",
  "youtube",
  "x",
  "twitch",
  "patreon",
  "substack",
  "linkedin",
];

const PLATFORM_LABELS: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X (Twitter)",
  twitch: "Twitch",
  patreon: "Patreon",
  substack: "Substack",
  linkedin: "LinkedIn",
};

function DisconnectButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="text-xs text-[var(--color-text-tertiary)] transition-colors hover:text-red-500 disabled:opacity-50"
    >
      Disconnect
    </button>
  );
}

export function ConnectedPlatformsList({ platforms }: Props) {
  return (
    <div className="space-y-2">
      {ALL_PLATFORMS.map((name) => {
        const existing = platforms.find((p) => p.platform === name);
        return (
          <div
            key={name}
            className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">
                {PLATFORM_LABELS[name] ?? name}
              </p>
              {existing?.platformHandle && (
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  @{existing.platformHandle}
                </p>
              )}
              {existing?.isVerified && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">Verified</p>
              )}
            </div>
            {existing ? (
              <form action={disconnectPlatform}>
                <input type="hidden" name="platformId" value={existing.id} />
                <DisconnectButton />
              </form>
            ) : (
              <span className="text-xs italic text-[var(--color-text-tertiary)]">
                Manual connection — paste your profile URL below
              </span>
            )}
          </div>
        );
      })}

      <div className="mt-6 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] p-4">
        <p className="text-xs text-[var(--color-text-tertiary)]">
          OAuth integrations coming in a future update. For now, connected platform verification is
          managed manually — contact support to verify your external accounts.
        </p>
      </div>
    </div>
  );
}
