"use client";

import { useEffect, useState } from "react";
import { formatRelativeTime } from "@/lib/relative-time";

type NotificationItem = {
  id: string;
  type: string;
  priority: string;
  body: string;
  isRead: boolean;
  isBatched: boolean;
  batchCount: number;
  createdAt: Date | string;
  referenceId: string | null;
  referenceType: string | null;
};

type Props = {
  initialItems: NotificationItem[];
  userId: string;
};

const TYPE_ICONS: Record<string, string> = {
  resonate: "◇",
  amplify: "↑",
  anchor: "△",
  attunement_new: "○",
  attunement_request: "○",
  attunement_approved: "●",
  band_crossed: "◆",
  integrity_milestone: "◆",
  platform_milestone: "★",
  digest_summary: "⋯",
};

function createdIso(createdAt: Date | string): string {
  return typeof createdAt === "string" ? createdAt : createdAt.toISOString();
}

export function NotificationsList({
  initialItems,
  userId: _userId,
}: Props) {
  const [items, setItems] = useState(initialItems);

  useEffect(() => {
    const unread = initialItems.filter((n) => !n.isRead);
    if (unread.length > 0) {
      void fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      }).then(() => {
        setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      });
    }
  }, [initialItems]);

  const highSignal = items.filter((n) => n.priority === "high");
  const standard = items.filter((n) => n.priority !== "high");

  if (items.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-tertiary)]">
        No notifications yet.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {highSignal.length > 0 && (
        <section>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Milestones
          </p>
          <div className="space-y-1">
            {highSignal.map((n) => (
              <NotifRow key={n.id} item={n} />
            ))}
          </div>
        </section>
      )}
      {standard.length > 0 && (
        <section>
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">
            Activity
          </p>
          <div className="space-y-1">
            {standard.map((n) => (
              <NotifRow key={n.id} item={n} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function NotifRow({ item }: { item: NotificationItem }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-[var(--radius-md)] px-4 py-3 ${
        !item.isRead
          ? "border border-[var(--color-border-default)] bg-[var(--color-surface-raised)]"
          : "border border-transparent"
      }`}
    >
      <span className="mt-0.5 shrink-0 font-mono text-sm text-[var(--color-text-tertiary)]">
        {TYPE_ICONS[item.type] ?? "·"}
      </span>
      <div className="min-w-0">
        <p
          className={`text-sm ${!item.isRead ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}
        >
          {item.body}
        </p>
        <p className="mt-0.5 font-mono text-xs text-[var(--color-text-tertiary)]">
          {formatRelativeTime(createdIso(item.createdAt))}
        </p>
      </div>
    </div>
  );
}
