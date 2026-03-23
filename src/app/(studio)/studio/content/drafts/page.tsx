import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getDrafts } from "@/lib/drafts";

export default async function DraftsPage() {
  const { user } = await getSession();
  if (!user) redirect("/sign-in");

  const userDrafts = await getDrafts(user.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-[var(--color-text-primary)]">
          Drafts
        </h1>
        <Link
          href="/studio/content/new"
          className="text-sm font-medium text-[var(--color-brand-primary)] hover:underline"
        >
          + New Signal
        </Link>
      </div>

      {userDrafts.length === 0 ? (
        <p className="text-sm text-[var(--color-text-tertiary)]">No drafts yet.</p>
      ) : (
        <ul className="space-y-3">
          {userDrafts.map((draft) => {
            const preview = draft.content
              ? draft.content.replace(/<[^>]*>/g, "").slice(0, 120)
              : "Empty draft";
            const updated = new Date(draft.updatedAt).toLocaleDateString();
            return (
              <li key={draft.id}>
                <Link
                  href={`/studio/content/new?draft=${draft.id}`}
                  className="block rounded-[var(--radius-lg)] border border-[var(--color-border-default)] p-4 transition-colors hover:bg-[var(--color-surface-overlay)]"
                >
                  <p className="line-clamp-2 text-sm text-[var(--color-text-primary)]">
                    {preview}
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
                    {draft.title ?? "Untitled"} · Updated {updated}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
