import { and, desc, eq, gte } from "drizzle-orm";
import { redirect } from "next/navigation";
import { CanvasSection } from "@/components/studio/CanvasSection";
import { DashboardStrip } from "@/components/studio/DashboardStrip";
import { MiniAnalytics } from "@/components/studio/MiniAnalytics";
import { getCoherenceScore, getScoreTrajectory } from "@/lib/coherence";
import { db } from "@/lib/db";
import { drafts, interactions, posts, soulLedger } from "@/lib/db/schema";
import { getSession } from "@/lib/auth/session";

export default async function StudioDashboardPage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const userId = user.id;

  const [score, trajectory] = await Promise.all([
    getCoherenceScore(userId),
    getScoreTrajectory(userId, 7),
  ]);

  const allPosts = await db
    .select({
      resonanceCount: posts.resonanceCount,
      anchorCount: posts.anchorCount,
    })
    .from(posts)
    .where(and(eq(posts.authorId, userId), eq(posts.status, "published")));

  const stats = allPosts.reduce<{
    postCount: number;
    resonanceCount: number;
    anchorCount: number;
  }>(
    (acc, p) => ({
      postCount: acc.postCount + 1,
      resonanceCount: acc.resonanceCount + (p.resonanceCount ?? 0),
      anchorCount: acc.anchorCount + (p.anchorCount ?? 0),
    }),
    { postCount: 0, resonanceCount: 0, anchorCount: 0 }
  );

  const [latestStamp] = await db
    .select({
      label: soulLedger.label,
      stampType: soulLedger.stampType,
      createdAt: soulLedger.createdAt,
    })
    .from(soulLedger)
    .where(eq(soulLedger.userId, userId))
    .orderBy(desc(soulLedger.createdAt))
    .limit(1);

  const recentDrafts = await db
    .select({
      id: drafts.id,
      title: drafts.title,
      content: drafts.content,
      isPinned: drafts.isPinned,
      updatedAt: drafts.updatedAt,
    })
    .from(drafts)
    .where(eq(drafts.authorId, userId))
    .orderBy(desc(drafts.isPinned), desc(drafts.updatedAt))
    .limit(5);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentInteractions = await db
    .select({ type: interactions.type })
    .from(interactions)
    .innerJoin(posts, eq(interactions.postId, posts.id))
    .where(
      and(
        eq(posts.authorId, userId),
        gte(interactions.createdAt, sevenDaysAgo)
      )
    );

  const last7Days = recentInteractions.reduce(
    (acc, i) => ({
      resonances: acc.resonances + (i.type === "RESONATE" ? 1 : 0),
      amplifies: acc.amplifies + (i.type === "AMPLIFY" ? 1 : 0),
      anchors: acc.anchors + (i.type === "ANCHOR" ? 1 : 0),
    }),
    { resonances: 0, amplifies: 0, anchors: 0 }
  );

  const [topPostRow] = await db
    .select({
      id: posts.id,
      content: posts.content,
      resonanceCount: posts.resonanceCount,
    })
    .from(posts)
    .where(and(eq(posts.authorId, userId), eq(posts.status, "published")))
    .orderBy(desc(posts.resonanceCount))
    .limit(1);

  const plain =
    topPostRow?.content.replace(/<[^>]*>/g, "").trim() ?? "";
  const topPost = topPostRow
    ? {
        id: topPostRow.id,
        contentPreview:
          plain.length > 80 ? plain.slice(0, 80) + "…" : plain,
        resonanceCount: topPostRow.resonanceCount,
      }
    : null;

  return (
    <div className="min-w-0">
      <DashboardStrip
        score={
          score
            ? {
                band: String(score.band),
                score: score.score != null ? String(score.score) : null,
              }
            : null
        }
        trajectory={trajectory}
        stats={stats}
        latestLedgerStamp={latestStamp ?? null}
      />
      <CanvasSection
        drafts={recentDrafts.map((d) => ({
          ...d,
          isPinned: d.isPinned ?? false,
        }))}
      />
      <MiniAnalytics last7Days={last7Days} topPost={topPost} />
    </div>
  );
}
