import { db } from "@/lib/db";
import { posts, soulLedger, users } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getCoherenceScore } from "@/lib/coherence";

/**
 * Lookup by handle — returns public profile fields (no password).
 * Includes: avatarUrl, bannerUrl, socialLinks, attunementMode, scoreVisible,
 * ledgerVisible, followerCount, followingCount, postCount, createdAt, creatorType.
 */
export async function getUserByUsername(username: string) {
  const [u] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
      socialLinks: users.socialLinks,
      attunementMode: users.attunementMode,
      scoreVisible: users.scoreVisible,
      ledgerVisible: users.ledgerVisible,
      followerCount: users.followerCount,
      followingCount: users.followingCount,
      postCount: users.postCount,
      createdAt: users.createdAt,
      creatorType: users.creatorType,
    })
    .from(users)
    .where(eq(users.username, username.toLowerCase()))
    .limit(1);
  return u ?? null;
}

export async function getPublicPostsForAuthor(authorId: string) {
  return db
    .select({
      id: posts.id,
      content: posts.content,
      publishedAt: posts.publishedAt,
      resonanceCount: posts.resonanceCount,
    })
    .from(posts)
    .where(
      and(
        eq(posts.authorId, authorId),
        eq(posts.visibility, "PUBLIC"),
        eq(posts.status, "published")
      )
    )
    .orderBy(desc(posts.publishedAt));
}

export async function getProfileData(handle: string, viewerId: string | null) {
  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      bannerUrl: users.bannerUrl,
      socialLinks: users.socialLinks,
      attunementMode: users.attunementMode,
      scoreVisible: users.scoreVisible,
      ledgerVisible: users.ledgerVisible,
      followerCount: users.followerCount,
      postCount: users.postCount,
      createdAt: users.createdAt,
      creatorType: users.creatorType,
    })
    .from(users)
    .where(eq(users.username, handle.toLowerCase()))
    .limit(1);

  if (!user) return null;

  const isOwner = viewerId === user.id;

  let scoreBand: string | null = null;
  let scoreValue: string | null = null;
  if (user.scoreVisible || isOwner) {
    const score = await getCoherenceScore(user.id);
    if (score) {
      scoreBand = score.band;
      if (isOwner) scoreValue = score.score as string;
    }
  }

  let ledgerEntries: Array<{
    id: string;
    stampType: string;
    label: string;
    description: string;
    isMilestone: boolean;
    milestoneLabel: string | null;
    createdAt: Date;
  }> = [];

  const canSeeLedger =
    isOwner ||
    user.ledgerVisible === "public" ||
    (user.ledgerVisible === "attunement_only" && viewerId !== null);

  if (canSeeLedger) {
    ledgerEntries = await db
      .select({
        id: soulLedger.id,
        stampType: soulLedger.stampType,
        label: soulLedger.label,
        description: soulLedger.description,
        isMilestone: soulLedger.isMilestone,
        milestoneLabel: soulLedger.milestoneLabel,
        createdAt: soulLedger.createdAt,
      })
      .from(soulLedger)
      .where(eq(soulLedger.userId, user.id))
      .orderBy(desc(soulLedger.createdAt))
      .limit(30);
  }

  return {
    user,
    isOwner,
    scoreBand,
    scoreValue,
    ledgerEntries,
    canSeeLedger,
  };
}
