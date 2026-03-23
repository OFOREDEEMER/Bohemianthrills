"use client";

import { useState, useTransition } from "react";
import { updatePrivacySettings } from "@/app/(studio)/settings/privacy/actions";

type Props = {
  privacy: {
    contentProtectionEnabled: boolean;
    fospaAttributionName: string | null;
    isPublic: boolean;
  };
};

export function PrivacySettingsForm({ privacy }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      await updatePrivacySettings(fd);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <section>
        <h2 className="mb-4 text-sm font-medium text-[var(--color-text-primary)]">
          Content protection
        </h2>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="contentProtectionEnabled"
            defaultChecked={privacy.contentProtectionEnabled}
            className="mt-0.5 rounded"
          />
          <div>
            <p className="text-sm text-[var(--color-text-primary)]">Enable content protection</p>
            <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
              Content hashing and FOSPA attribution applied to all published posts. Protects your
              authorship record.
            </p>
          </div>
        </label>
        <div className="mt-4">
          <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]">
            Attribution name
          </label>
          <p className="mb-2 text-xs text-[var(--color-text-tertiary)]">
            Name used in FOSPA attribution notices. Defaults to your display name if blank.
          </p>
          <input
            name="fospaAttributionName"
            type="text"
            defaultValue={privacy.fospaAttributionName ?? ""}
            maxLength={100}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium text-[var(--color-text-primary)]">
          Visibility defaults
        </h2>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="isPublic"
            defaultChecked={privacy.isPublic}
            className="mt-0.5 rounded"
          />
          <div>
            <p className="text-sm text-[var(--color-text-primary)]">Public profile</p>
            <p className="mt-0.5 text-xs text-[var(--color-text-tertiary)]">
              When enabled, your profile can be discovered by others on the platform.
            </p>
          </div>
        </label>
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium text-[var(--color-text-primary)]">
          Search indexing
        </h2>
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] px-4 py-3">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Public posts are indexed for discovery on this platform. Intimate and Ritual posts are
            never indexed.
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
            External search engine indexing control coming in a future update.
          </p>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
        {saved && <span className="text-sm text-emerald-600 dark:text-emerald-400">Saved</span>}
      </div>
    </form>
  );
}
