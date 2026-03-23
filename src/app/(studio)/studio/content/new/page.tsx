import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { ComposeClient } from "./compose-client";

export default async function NewSignalPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-8 font-display text-2xl font-semibold text-[var(--color-text-primary)]">
        New Signal
      </h1>
      <Suspense
        fallback={
          <p className="text-sm text-[var(--color-text-tertiary)]">Loading…</p>
        }
      >
        <ComposeClient />
      </Suspense>
    </div>
  );
}
