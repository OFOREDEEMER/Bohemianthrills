"use client";

import { useEffect, useRef } from "react";

type Variant = "error" | "success" | "info";

const VARIANT_STYLES: Record<
  Variant,
  { border: string; bg: string; text: string }
> = {
  error: {
    border: "border-[var(--color-destructive)]/40",
    bg: "bg-[var(--color-surface-overlay)]",
    text: "text-[var(--color-text-primary)]",
  },
  success: {
    border: "border-emerald-500/40",
    bg: "bg-[var(--color-surface-overlay)]",
    text: "text-[var(--color-text-primary)]",
  },
  info: {
    border: "border-[var(--color-border-brand)]",
    bg: "bg-[var(--color-surface-overlay)]",
    text: "text-[var(--color-text-primary)]",
  },
};

/**
 * Fixed banner for client-side feedback (replaces `alert()` for production UX).
 */
export function ClientMessageBanner({
  message,
  variant = "error",
  autoDismissMs = 8000,
  onDismiss,
}: {
  message: string | null;
  variant?: Variant;
  autoDismissMs?: number;
  onDismiss: () => void;
}) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!message || autoDismissMs <= 0) return;
    const t = setTimeout(() => dismissRef.current(), autoDismissMs);
    return () => clearTimeout(t);
  }, [message, autoDismissMs]);

  if (!message) return null;

  const s = VARIANT_STYLES[variant];

  return (
    <div
      className={`fixed left-1/2 top-20 z-[100] flex max-w-md -translate-x-1/2 items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3 shadow-[var(--shadow-lg)] ${s.border} ${s.bg}`}
      role={variant === "error" ? "alert" : "status"}
    >
      <p className={`flex-1 text-sm ${s.text}`}>{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded p-0.5 text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
        aria-label="Dismiss"
      >
        ×
      </button>
    </div>
  );
}
