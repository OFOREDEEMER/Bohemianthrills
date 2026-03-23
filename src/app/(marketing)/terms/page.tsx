import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="font-display text-3xl text-[var(--color-text-primary)]">
        Terms of service
      </h1>
      <p className="mt-4 text-[var(--color-text-secondary)]">
        Terms of service will be published here.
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
