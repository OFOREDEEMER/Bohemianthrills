import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function StudioSoulLedgerPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
        Soul Ledger
      </h1>
      <p className="mt-2 text-sm text-[var(--color-text-tertiary)]">
        Full ledger view — coming in a later phase.
      </p>
    </div>
  );
}
