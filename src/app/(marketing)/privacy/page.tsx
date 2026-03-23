import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="font-display text-3xl text-[var(--color-text-primary)]">
        Privacy policy
      </h1>
      <p className="mt-4 text-[var(--color-text-secondary)]">
        Privacy policy will be published here.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block text-sm text-[var(--color-brand-primary)] hover:underline"
      >
        ← Home
      </Link>
    </div>
  );
}
