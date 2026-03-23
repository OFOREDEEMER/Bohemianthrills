"use client";

import { useFormState, useFormStatus } from "react-dom";
import { signUp, type SignUpState } from "../actions";

const initial: SignUpState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full min-h-[44px] rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] font-medium text-[var(--color-text-inverse)] disabled:opacity-50"
    >
      {pending ? "Creating…" : "Create account"}
    </button>
  );
}

export function SignUpForm() {
  const [state, formAction] = useFormState(signUp, initial);

  return (
    <form action={formAction} className="mt-8 space-y-4">
      {state.error && (
        <p className="text-sm text-[var(--color-destructive)]">{state.error}</p>
      )}
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Display name
        </label>
        <input
          name="displayName"
          required
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 text-[var(--color-text-primary)]"
        />
        {state.fieldErrors?.displayName && (
          <p className="mt-1 text-xs text-[var(--color-destructive)]">
            {state.fieldErrors.displayName}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Username
        </label>
        <input
          name="username"
          required
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 font-mono text-[var(--color-text-primary)]"
          placeholder="handle"
        />
        {state.fieldErrors?.username && (
          <p className="mt-1 text-xs text-[var(--color-destructive)]">
            {state.fieldErrors.username}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Email
        </label>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 text-[var(--color-text-primary)]"
        />
        {state.fieldErrors?.email && (
          <p className="mt-1 text-xs text-[var(--color-destructive)]">
            {state.fieldErrors.email}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Password
        </label>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 text-[var(--color-text-primary)]"
        />
        {state.fieldErrors?.password && (
          <p className="mt-1 text-xs text-[var(--color-destructive)]">
            {state.fieldErrors.password}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm text-[var(--color-text-secondary)]">
          Confirm password
        </label>
        <input
          name="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          className="mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-2 text-[var(--color-text-primary)]"
        />
        {state.fieldErrors?.confirmPassword && (
          <p className="mt-1 text-xs text-[var(--color-destructive)]">
            {state.fieldErrors.confirmPassword}
          </p>
        )}
      </div>
      <SubmitButton />
    </form>
  );
}
