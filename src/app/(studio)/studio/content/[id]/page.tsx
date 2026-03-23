import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { sanitizePostHtml } from "@/lib/sanitize-html";
import { formatRelativeTime } from "@/lib/relative-time";
import { PostActions } from "@/components/content/PostActions";

interface Props {
  params: { id: string };
}

export default async function ContentPostPage({ params }: Props) {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [post] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.id, params.id), eq(posts.authorId, user.id)))
    .limit(1);

  if (!post || post.status === "deleted") notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center gap-3">
        <Link
          href="/studio/content"
          className="text-sm text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
        >
          ← Content
        </Link>
      </div>

      <article className="mb-8">
        <div
          className="prose prose-sm max-w-none text-[var(--color-text-primary)]"
          dangerouslySetInnerHTML={{ __html: sanitizePostHtml(post.content) }}
        />
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--color-text-tertiary)]">
          <span>{formatRelativeTime(post.publishedAt.toISOString())}</span>
          <span>{post.visibility}</span>
          <span>{post.contentMode}</span>
          <span>{post.resonanceCount} resonances</span>
          <span>{post.amplifyCount} amplifies</span>
          <span>{post.anchorCount} anchors</span>
        </div>
        {post.contentHash && (
          <p className="mt-2 font-mono text-xs text-[var(--color-text-tertiary)]">
            Hash: {post.contentHash.slice(0, 16)}…
          </p>
        )}
      </article>

      <PostActions postId={post.id} status={post.status} />
    </div>
  );
}
