import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { and, desc, eq, ne } from "drizzle-orm";
import { ContentList } from "@/components/content/ContentList";

export default async function ContentPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const published = await db
    .select({
      id: posts.id,
      content: posts.content,
      contentMode: posts.contentMode,
      visibility: posts.visibility,
      status: posts.status,
      resonanceCount: posts.resonanceCount,
      amplifyCount: posts.amplifyCount,
      anchorCount: posts.anchorCount,
      publishedAt: posts.publishedAt,
      scheduledFor: posts.scheduledFor,
    })
    .from(posts)
    .where(and(eq(posts.authorId, user.id), ne(posts.status, "deleted")))
    .orderBy(desc(posts.publishedAt))
    .limit(100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-2xl text-[var(--color-text-primary)]">
          Content
        </h1>
        <Link
          href="/studio/content/new"
          className="rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          New
        </Link>
      </div>
      <ContentList posts={published} />
    </div>
  );
}
