import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { getCoherenceScore, getScoreTrajectory } from "@/lib/coherence";
import { db } from "@/lib/db";
import { coherenceEvents } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { ScoreDashboard } from "@/components/score/ScoreDashboard";

export const metadata = { title: "Coherence Score — Studio" };

export default async function ScorePage() {
  const { user, session } = await getSession();
  if (!user || !session) redirect("/sign-in");

  const [score, trajectory7, trajectory30] = await Promise.all([
    getCoherenceScore(user.id),
    getScoreTrajectory(user.id, 7),
    getScoreTrajectory(user.id, 30),
  ]);

  const recentEvents = await db
    .select({
      id: coherenceEvents.id,
      eventType: coherenceEvents.eventType,
      dimension: coherenceEvents.dimension,
      scoreDelta: coherenceEvents.scoreDelta,
      scoreAfter: coherenceEvents.scoreAfter,
      bandBefore: coherenceEvents.bandBefore,
      bandAfter: coherenceEvents.bandAfter,
      occurredAt: coherenceEvents.occurredAt,
    })
    .from(coherenceEvents)
    .where(eq(coherenceEvents.userId, user.id))
    .orderBy(desc(coherenceEvents.occurredAt))
    .limit(50);

  return (
    <ScoreDashboard
      score={score}
      trajectory7={trajectory7}
      trajectory30={trajectory30}
      recentEvents={recentEvents}
    />
  );
}
