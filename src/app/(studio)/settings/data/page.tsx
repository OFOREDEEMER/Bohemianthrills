import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { DataExportPage } from "@/components/settings/DataExportPage";

export default async function DataSettingsPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-display mb-2 text-2xl text-[var(--color-text-primary)]">Your data</h1>
      <p className="mb-8 text-sm text-[var(--color-text-tertiary)]">
        Export everything — your posts, Soul Ledger, score history, interactions, and attunements.
      </p>
      <DataExportPage />
    </div>
  );
}
