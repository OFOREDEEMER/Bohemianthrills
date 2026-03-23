"use client";

import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { changeEmail, changePassword, deleteAccount } from "@/app/(studio)/settings/account/actions";

type Props = {
  account: {
    email: string;
    username: string;
    createdAt: Date;
  };
};

function DeleteAccountButton({ confirmOk }: { confirmOk: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || !confirmOk}
      className="rounded-[var(--radius-md)] border border-red-400 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-red-400 dark:hover:bg-red-950/30"
    >
      {pending ? "Deleting…" : "Delete account"}
    </button>
  );
}

export function AccountSettingsForm({ account }: Props) {
  const [emailPending, startEmailTransition] = useTransition();
  const [passwordPending, startPasswordTransition] = useTransition();
  const [emailSaved, setEmailSaved] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-1 text-sm font-medium text-[var(--color-text-primary)]">Handle</h2>
        <p className="text-sm text-[var(--color-text-secondary)]">@{account.username}</p>
        <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
          Handle changes have a 30-day cooldown. Contact support to request a change.
        </p>
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium text-[var(--color-text-primary)]">Email address</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            startEmailTransition(async () => {
              const result = await changeEmail(fd);
              if (result?.error) {
                setError(result.error);
              } else {
                setEmailSaved(true);
                setTimeout(() => setEmailSaved(false), 2000);
              }
            });
          }}
          className="space-y-3"
        >
          <input
            name="newEmail"
            type="email"
            defaultValue={account.email}
            required
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
          <input
            name="currentPassword"
            type="password"
            placeholder="Current password to confirm"
            required
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={emailPending}
              className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {emailPending ? "Updating…" : "Update email"}
            </button>
            {emailSaved && (
              <span className="text-sm text-emerald-600 dark:text-emerald-400">Updated</span>
            )}
          </div>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-sm font-medium text-[var(--color-text-primary)]">Password</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setError(null);
            startPasswordTransition(async () => {
              const result = await changePassword(fd);
              if (result?.error) {
                setError(result.error);
              } else {
                setPasswordSaved(true);
                setTimeout(() => setPasswordSaved(false), 2000);
                (e.target as HTMLFormElement).reset();
              }
            });
          }}
          className="space-y-3"
        >
          <input
            name="currentPassword"
            type="password"
            placeholder="Current password"
            required
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
          <input
            name="newPassword"
            type="password"
            placeholder="New password (min 8 characters)"
            required
            minLength={8}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={passwordPending}
              className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {passwordPending ? "Changing…" : "Change password"}
            </button>
            {passwordSaved && (
              <span className="text-sm text-emerald-600 dark:text-emerald-400">Changed</span>
            )}
          </div>
        </form>
      </section>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <section className="rounded-[var(--radius-lg)] border border-red-200 p-5 dark:border-red-900/50">
        <h2 className="mb-2 text-sm font-medium text-red-600 dark:text-red-400">Danger zone</h2>
        <p className="mb-4 text-xs text-[var(--color-text-tertiary)]">
          Deleting your account is permanent. Your posts will be removed, but your Soul Ledger data
          is retained for integrity purposes per our terms of service.
        </p>
        <input
          type="text"
          placeholder={`Type "${account.username}" to confirm`}
          value={deleteConfirm}
          onChange={(e) => setDeleteConfirm(e.target.value)}
          className="mb-3 w-full max-w-xs rounded-[var(--radius-md)] border border-red-200 bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-red-400 dark:border-red-900/50"
        />
        <form action={deleteAccount}>
          <input type="hidden" name="handle" value={account.username} />
          <DeleteAccountButton confirmOk={deleteConfirm === account.username} />
        </form>
      </section>
    </div>
  );
}
