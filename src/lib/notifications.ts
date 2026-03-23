import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";

export type NotificationType =
  | "resonate"
  | "amplify"
  | "anchor"
  | "attunement_new"
  | "attunement_request"
  | "attunement_approved"
  | "band_crossed"
  | "integrity_milestone"
  | "platform_milestone"
  | "digest_summary";

const HIGH_SIGNAL_TYPES: NotificationType[] = [
  "band_crossed",
  "integrity_milestone",
  "platform_milestone",
  "attunement_approved",
];

const DIGEST_UNREAD_THRESHOLD = 50;

const NOTIFICATION_BODIES: Record<
  NotificationType,
  (actorHandle?: string, extra?: string) => string
> = {
  resonate: (h) => `${h ?? "Someone"} resonated with your post`,
  amplify: (h) => `${h ?? "Someone"} amplified your post`,
  anchor: (h) => `${h ?? "Someone"} anchored your post`,
  attunement_new: (h) => `${h ?? "Someone"} attuned to you`,
  attunement_request: (h) =>
    `${h ?? "Someone"} requested to attune to you`,
  attunement_approved: (h) =>
    `${h ?? "A creator"} approved your attunement request`,
  band_crossed: (_, extra) => extra ?? "Your Coherence Score entered a new band",
  integrity_milestone: (_, extra) => extra ?? "Integrity milestone reached",
  platform_milestone: (_, extra) => extra ?? "Platform milestone reached",
  digest_summary: () =>
    "You have many unread notifications — open this page for a full list.",
};

function notExpired() {
  return or(
    isNull(notifications.expiresAt),
    gt(notifications.expiresAt, new Date())
  );
}

export async function createNotification(params: {
  userId: string;
  type: NotificationType;
  actorId?: string | null;
  actorHandle?: string;
  referenceId?: string;
  referenceType?: string;
  body?: string;
  customBody?: string;
}): Promise<void> {
  const {
    userId,
    type,
    actorId,
    actorHandle,
    referenceId,
    referenceType,
    customBody,
  } = params;

  const priority = HIGH_SIGNAL_TYPES.includes(type) ? "high" : "standard";
  const body = params.body ?? NOTIFICATION_BODIES[type](actorHandle, customBody);

  const isBatchable = ["resonate", "amplify", "anchor", "attunement_new"].includes(
    type
  );

  if (isBatchable && referenceId) {
    const [existing] = await db
      .select({ id: notifications.id, batchCount: notifications.batchCount })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.type, type),
          eq(notifications.referenceId, referenceId),
          eq(notifications.isRead, false),
          eq(notifications.isBatched, true),
          notExpired()
        )
      )
      .limit(1);

    if (existing) {
      const nextCount = existing.batchCount + 1;
      const label =
        type === "resonate"
          ? "resonances"
          : type === "amplify"
            ? "amplifies"
            : type === "anchor"
              ? "anchors"
              : "attunements";
      await db
        .update(notifications)
        .set({
          batchCount: nextCount,
          body: `${nextCount} ${label} on your post`,
        })
        .where(eq(notifications.id, existing.id));
      return;
    }
  }

  if (priority === "standard") {
    const unread = await getUnreadCount(userId);
    if (unread >= DIGEST_UNREAD_THRESHOLD) {
      const [digest] = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, userId),
            eq(notifications.type, "digest_summary"),
            eq(notifications.isRead, false),
            notExpired()
          )
        )
        .limit(1);

      if (!digest) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        await db.insert(notifications).values({
          userId,
          type: "digest_summary",
          priority: "standard",
          body: NOTIFICATION_BODIES.digest_summary(),
          isBatched: false,
          batchCount: 1,
          expiresAt,
        });
      }
      return;
    }
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await db.insert(notifications).values({
    userId,
    type,
    priority,
    actorId: actorId ?? null,
    referenceId: referenceId ?? null,
    referenceType: referenceType ?? null,
    body,
    isBatched: isBatchable,
    expiresAt,
  });
}

export async function getUnreadCount(userId: string): Promise<number> {
  const [result] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false),
        notExpired()
      )
    );
  return result?.count ?? 0;
}
