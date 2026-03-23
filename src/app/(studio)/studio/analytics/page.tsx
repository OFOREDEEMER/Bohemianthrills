import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function StudioAnalyticsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Analytics
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
        Detailed reach and engagement analytics are on the roadmap. For now,
        use your Score dashboard and Soul Ledger for signal and resonance
        insights.
      </p>
      <ul className="mt-6 list-inside list-disc space-y-2 text-sm text-[var(--color-text-tertiary)]">
        <li>
          <a
            href="/studio/score"
            className="text-[var(--color-brand-primary)] hover:underline"
          >
            Coherence score
          </a>
        </li>
        <li>
          <a
            href="/studio/soul-ledger"
            className="text-[var(--color-brand-primary)] hover:underline"
          >
            Soul Ledger
          </a>
        </li>
      </ul>
    </div>
  );
}
