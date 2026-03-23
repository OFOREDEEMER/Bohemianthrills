"use client";

import { useMemo, useState } from "react";
import { ModeSelector } from "./ModeSelector";
import { PostModeSelector } from "./PostModeSelector";
import { RichTextArea } from "./RichTextArea";
import { IntegrityPreview } from "./IntegrityPreview";
import { PublishControl } from "./PublishControl";
import { ContentMode, PostVisibility } from "@/types/social";
import type { PostFormType } from "@/types/composer";

export function ComposerEditor() {
  const [contentMode, setContentMode] = useState(ContentMode.HUMAN);
  const [postMode, setPostMode] = useState(PostVisibility.PUBLIC);
  const [postType, setPostType] = useState<PostFormType>("SHORT_FORM");
  const [body, setBody] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [published, setPublished] = useState(false);

  const wordCount = useMemo(() => {
    const w = body.trim().split(/\s+/).filter(Boolean);
    return w.length;
  }, [body]);

  const canPublish = Boolean(body.trim()) && !published;

  const payload = {
    contentMode,
    postMode,
    postType,
    body,
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-[var(--radius-md)] border border-[var(--color-border-brand)] bg-[var(--color-surface-overlay)] px-4 py-2 text-sm text-[var(--color-text-primary)] shadow-[var(--shadow-lg)]"
          role="status"
        >
          {toast}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3 lg:items-start">
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-2">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)]">
              Mode
            </h2>
            <ModeSelector
              value={contentMode}
              onChange={setContentMode}
              disabled={published}
            />
            {contentMode === ContentMode.HUMAN && (
              <p className="text-xs text-[var(--color-text-tertiary)]">
                Co-Creation and AI modes are available when you choose them
                explicitly — your authenticity stamp reflects how the signal was
                made.
              </p>
            )}
          </section>

          <RichTextArea
            postType={postType}
            onPostTypeChange={setPostType}
            value={body}
            onChange={setBody}
          />

          <PostModeSelector
            value={postMode}
            onChange={setPostMode}
            disabled={published}
          />

          <PublishControl
            canPublish={canPublish}
            onPublish={() => {
              setPublished(true);
              setToast(
                "Preview only — open Studio → New Signal to publish to your feed."
              );
              setTimeout(() => setToast(null), 5000);
            }}
            onSaveDraft={() => {
              setToast("Draft saved in this preview. Use Studio for real drafts.");
              setTimeout(() => setToast(null), 4000);
            }}
            onDiscard={() => {
              if (confirm("Discard this draft?")) {
                setBody("");
                setPublished(false);
              }
            }}
          />
        </div>

        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-24">
            <IntegrityPreview
              contentMode={contentMode}
              postMode={postMode}
              postType={postType}
              wordCount={wordCount}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
