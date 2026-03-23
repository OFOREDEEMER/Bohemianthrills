import Link from "next/link";

export default function PasswordResetPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Password reset
      </h1>
      <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
        Password reset by email isn&apos;t enabled yet. If you&apos;re locked
        out, contact support. Otherwise, sign in with your existing password.
      </p>
      <Link
        href="/sign-in"
        className="mt-8 inline-block text-sm text-[var(--color-brand-primary)] hover:underline"
      >
        Back to sign in
      </Link>
    </div>
  );
}
