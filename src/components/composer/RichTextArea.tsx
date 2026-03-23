"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PostFormType } from "@/types/composer";

const LIMITS: Record<Exclude<PostFormType, "VISUAL">, number> = {
  SHORT_FORM: 1000,
  LONG_FORM: 50_000,
};

interface Props {
  postType: PostFormType;
  onPostTypeChange: (t: PostFormType) => void;
  value: string;
  onChange: (v: string) => void;
  onAutosaveState?: (s: "idle" | "saving" | "saved") => void;
}

export function RichTextArea({
  postType,
  onPostTypeChange,
  value,
  onChange,
  onAutosaveState,
}: Props) {
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );

  const limit =
    postType === "VISUAL" ? LIMITS.SHORT_FORM : LIMITS[postType as "SHORT_FORM" | "LONG_FORM"];

  const pct = limit > 0 ? value.length / limit : 0;
  const showCount = pct >= 0.8;

  useEffect(() => {
    onAutosaveState?.(saveState);
  }, [saveState, onAutosaveState]);

  useEffect(() => {
    if (!value.trim()) {
      setSaveState("idle");
      return;
    }
    setSaveState("saving");
    const t = setTimeout(() => setSaveState("saved"), 2000);
    return () => clearTimeout(t);
  }, [value]);

  useEffect(() => {
    if (saveState !== "saved") return;
    const t = setTimeout(() => setSaveState("idle"), 2000);
    return () => clearTimeout(t);
  }, [saveState]);

  const tags = useMemo(() => {
    const m = value.match(/#[\w]+/g);
    return m ?? [];
  }, [value]);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      let next = e.target.value;
      if (next.length > limit) next = next.slice(0, limit);
      onChange(next);
    },
    [limit, onChange]
  );

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] p-4">
      <div className="mb-3 flex flex-wrap gap-2">
        {(["SHORT_FORM", "LONG_FORM", "VISUAL"] as PostFormType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onPostTypeChange(t)}
            className={`rounded-full border px-3 py-1 font-mono text-xs uppercase tracking-wide ${
              postType === t
                ? "border-[var(--color-brand-primary)] text-[var(--color-text-brand)]"
                : "border-[var(--color-border-default)] text-[var(--color-text-tertiary)]"
            }`}
          >
            {t.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      {postType === "VISUAL" ? (
        <p className="mb-3 text-sm text-[var(--color-text-tertiary)]">
          Short caption + media.{" "}
          <span title="Media upload in v2" className="cursor-help underline decoration-dotted">
            Media upload in v2
          </span>
        </p>
      ) : null}

      <label className="sr-only" htmlFor="composer-body">
        Post body
      </label>
      <textarea
        id="composer-body"
        value={value}
        onChange={handleInput}
        rows={postType === "LONG_FORM" ? 16 : 6}
        placeholder="What are you creating?"
        className="w-full resize-y rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] px-3 py-2 font-sans text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-brand)] focus:outline-none focus:ring-1 focus:ring-[var(--color-brand-primary)]/40"
      />

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-tertiary)]">
        <span
          className={`transition-opacity duration-[var(--transition-slow)] ${
            saveState === "idle" ? "opacity-0" : "opacity-100"
          }`}
          aria-live="polite"
        >
          {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : ""}
        </span>
        {showCount && (
          <span className="font-mono">
            {value.length.toLocaleString()} / {limit.toLocaleString()}
          </span>
        )}
      </div>

      {tags.length > 0 && (
        <p className="mt-2 font-mono text-xs text-[var(--color-text-secondary)]">
          Hashtags: {tags.join(" ")}
        </p>
      )}
    </div>
  );
}
