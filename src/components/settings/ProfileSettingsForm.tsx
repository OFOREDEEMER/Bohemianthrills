"use client";

import { useState, useTransition } from "react";
import { updateProfile } from "@/app/(studio)/settings/actions";

type SocialLink = { platform: string; url: string; displayLabel?: string };

type Props = {
  profile: {
    username: string;
    displayName: string;
    bio: string | null;
    avatarUrl: string | null;
    bannerUrl: string | null;
    socialLinks: SocialLink[] | null;
    attunementMode: string;
    scoreVisible: boolean;
    ledgerVisible: string;
    updatedAt: Date;
  };
};

const ATTUNEMENT_LABELS: Record<string, string> = {
  open: "Open — anyone can attune",
  approval: "Approval required",
  closed: "Closed — no new attunements",
};

const LEDGER_LABELS: Record<string, string> = {
  public: "Public — anyone can view",
  attunement_only: "Attuned only",
  private: "Private — only you",
};

export function ProfileSettingsForm({ profile }: Props) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateProfile(formData);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-8">
      <Field label="Display name">
        <input
          name="displayName"
          defaultValue={profile.displayName}
          maxLength={80}
          required
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      <Field label="Bio">
        <textarea
          name="bio"
          defaultValue={profile.bio ?? ""}
          maxLength={300}
          rows={3}
          className="w-full resize-none rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      <Field label="Avatar URL" hint="Direct image URL (MinIO upload coming)">
        <input
          name="avatarUrl"
          type="url"
          defaultValue={profile.avatarUrl ?? ""}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      <Field label="Banner URL" hint="Direct image URL (MinIO upload coming)">
        <input
          name="bannerUrl"
          type="url"
          defaultValue={profile.bannerUrl ?? ""}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        />
      </Field>

      <Field label="Who can attune to you">
        <select
          name="attunementMode"
          defaultValue={profile.attunementMode}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        >
          <option value="open">{ATTUNEMENT_LABELS.open}</option>
          <option value="approval">{ATTUNEMENT_LABELS.approval}</option>
          <option value="closed">{ATTUNEMENT_LABELS.closed}</option>
        </select>
      </Field>

      <Field label="Coherence Score visibility">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="scoreVisible"
            defaultChecked={profile.scoreVisible}
            className="rounded"
          />
          <span className="text-sm text-[var(--color-text-secondary)]">
            Show score band on my public profile
          </span>
        </label>
      </Field>

      <Field label="Integrity record visibility">
        <select
          name="ledgerVisible"
          defaultValue={profile.ledgerVisible}
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
        >
          <option value="public">{LEDGER_LABELS.public}</option>
          <option value="attunement_only">{LEDGER_LABELS.attunement_only}</option>
          <option value="private">{LEDGER_LABELS.private}</option>
        </select>
      </Field>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Saving…" : "Save changes"}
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

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]">
        {label}
      </label>
      {hint && (
        <p className="mb-1.5 text-xs text-[var(--color-text-tertiary)]">{hint}</p>
      )}
      {children}
    </div>
  );
}
