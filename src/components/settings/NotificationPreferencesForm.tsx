"use client";

import { useTransition, useState } from "react";
import { updateNotificationPreferences } from "@/app/(studio)/settings/notifications/actions";

type Props = {
  prefs: {
    emailEnabled: boolean;
    emailFrequency: string | null;
    pushEnabled: boolean;
  };
};

export function NotificationPreferencesForm({ prefs }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateNotificationPreferences(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-6">
      <div>
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            name="emailEnabled"
            defaultChecked={prefs.emailEnabled}
            className="rounded"
          />
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              Email notifications
            </p>
            <p className="text-xs text-[var(--color-text-tertiary)]">
              Off by default. Enable to receive summary emails.
            </p>
          </div>
        </label>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]">
          Email frequency
        </label>
        <select
          name="emailFrequency"
          defaultValue={prefs.emailFrequency ?? "weekly"}
          className="w-full max-w-xs rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        >
          <option value="instant">Instant</option>
          <option value="daily">Daily digest</option>
          <option value="weekly">Weekly digest</option>
        </select>
      </div>

      <div>
        <label className="flex cursor-not-allowed items-center gap-3 opacity-50">
          <input
            type="checkbox"
            disabled
            defaultChecked={false}
            className="rounded"
          />
          <div>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">
              Push notifications
            </p>
            <p className="text-xs text-[var(--color-text-tertiary)]">
              Browser push isn&apos;t available on web yet — we&apos;ll add it
              when we ship companion apps.
            </p>
          </div>
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
        {saved && (
          <span className="text-sm text-emerald-600 dark:text-emerald-400">
            Saved
          </span>
        )}
      </div>
    </form>
  );
}
