import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getCoherenceScore, getScoreTrajectory } from "@/lib/coherence";
import { getSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  const { user: sessionUser } = await getSession();
  const { userId } = params;
  const isOwner = sessionUser?.id === userId;

  const [targetUser] = await db
    .select({ scoreVisible: users.scoreVisible })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const score = await getCoherenceScore(userId);
  if (!score) {
    return NextResponse.json({ score: null });
  }

  if (!isOwner) {
    if (!targetUser.scoreVisible) {
      return NextResponse.json({ score: null });
    }
    return NextResponse.json({
      score: {
        band: score.band,
      },
    });
  }

  const url = new URL(req.url);
  const trajectoryDays = url.searchParams.get("trajectory") === "30" ? 30 : 7;
  const trajectory = await getScoreTrajectory(userId, trajectoryDays);

  return NextResponse.json({
    score: {
      band: score.band,
      score: score.score,
      dimensions: {
        contentCoherence: score.dimContentCoherence,
        clarity: score.dimClarity,
        innovation: score.dimInnovation,
        creativeConsistency: score.dimCreativeConsistency,
        coCreativeBalance: score.dimCoCreativeBalance,
        communityConduct: score.dimCommunityConduct,
        commerceIntegrity: score.dimCommerceIntegrity,
        depthOfSignal: score.dimDepthOfSignal,
        originality: score.dimOriginality,
        repairIndex: score.dimRepairIndex,
        presenceConsistency: score.dimPresenceConsistency,
        crossPlatformAlignment: score.dimCrossPlatformAlignment,
      },
      calculatedAt: score.calculatedAt,
    },
    trajectory,
  });
}
