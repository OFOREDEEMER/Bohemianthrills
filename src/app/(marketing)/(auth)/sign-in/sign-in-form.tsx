"use client";

import { useFormState, useFormStatus } from "react-dom";
import { signIn, type SignUpState } from "../actions";

const initial: SignUpState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full min-h-[44px] rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] font-medium text-[var(--color-text-inverse)] disabled:opacity-50"
    >
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export function SignInForm() {
  const [state, formAction] = useFormState(signIn, initial);

  return (
    <form action={formAction} className="mt-8 space-y-4">
      {state.error && (
        <p className="text-sm text-[var(--color-destructive)]">{state.error}</p>
      )}
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Email or username
        </label>
        <input
          name="identifier"
          required
          autoComplete="username"
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 text-[var(--color-text-primary)]"
        />
      </div>
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Password
        </label>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 text-[var(--color-text-primary)]"
        />
      </div>
      <SubmitButton />
    </form>
  );
}
