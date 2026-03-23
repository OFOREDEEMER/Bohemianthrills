"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useSearchParams } from "next/navigation";
import { publishSignal } from "./actions";
import {
  ModeSelectorMvp,
  type ContentModeMvp,
} from "@/components/composer/ModeSelectorMvp";
import { TiptapEditor } from "@/components/composer/TiptapEditor";
import {
  VisibilitySelector,
  type Visibility,
} from "@/components/composer/VisibilitySelector";
import { SchedulePicker } from "@/components/composer/SchedulePicker";
import {
  MediaUploader,
  type MediaFile,
} from "@/components/composer/MediaUploader";
import { AutosaveIndicator } from "@/components/composer/AutosaveIndicator";
import { buildScheduledDate, type TimeSlot } from "@/lib/schedule";
import { UpgradePrompt } from "@/components/billing/UpgradePrompt";

export function ComposeClient() {
  const searchParams = useSearchParams();
  const draftParam = searchParams.get("draft");
  const errorParam = searchParams.get("error");

  const [contentMode, setContentMode] = useState<ContentModeMvp>("HUMAN");
  const [visibility, setVisibility] = useState<Visibility>("PUBLIC");
  const [html, setHtml] = useState("");
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [schedule, setSchedule] = useState<{
    date: string;
    slot: TimeSlot;
  } | null>(null);
  const [draftId, setDraftId] = useState<string | undefined>(undefined);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [pending, startTransition] = useTransition();
  const [editorMount, setEditorMount] = useState({ key: 0, html: "" });

  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedContent = useRef("");

  const loadDraft = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/drafts/${id}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        draft?: {
          id: string;
          content: string | null;
          contentMode: ContentModeMvp | null;
          visibility: Visibility | null;
        };
      };
      const d = data.draft;
      if (!d) return;
      const body = d.content ?? "";
      setEditorMount({ key: Date.now(), html: body });
      setHtml(body);
      setDraftId(d.id);
      lastSavedContent.current = body;
      if (d.contentMode) setContentMode(d.contentMode);
      if (d.visibility) setVisibility(d.visibility);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (draftParam) void loadDraft(draftParam);
  }, [draftParam, loadDraft]);

  useEffect(() => {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);

    if (!html || html === lastSavedContent.current) return;

    autosaveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/drafts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            draftId,
            content: html,
            contentMode,
            visibility,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { draft: { id: string } };
          setDraftId(data.draft.id);
          setSavedAt(new Date());
          lastSavedContent.current = html;
        }
      } catch {
        /* silent */
      }
    }, 30_000);

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [html, contentMode, visibility, draftId]);

  function getMediaType(): "none" | "image" | "video" | "audio" {
    if (mediaFiles.length === 0) return "none";
    const mime = mediaFiles[0].mimeType;
    if (mime.startsWith("image/")) return "image";
    if (mime.startsWith("video/")) return "video";
    if (mime.startsWith("audio/")) return "audio";
    return "none";
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("content", html);
    fd.set("contentMode", contentMode);
    fd.set("visibility", visibility);
    fd.set("mediaKeys", JSON.stringify(mediaFiles.map((f) => f.objectKey)));
    fd.set("mediaType", getMediaType());
    if (draftId) fd.set("draftId", draftId);
    if (schedule) {
      const scheduled = buildScheduledDate(schedule.date, schedule.slot);
      fd.set("scheduledFor", scheduled.toISOString());
    }
    startTransition(async () => {
      await publishSignal(fd);
    });
  }

  const plainLen = html.replace(/<[^>]*>/g, "").length;
  const canPublish = plainLen > 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {errorParam === "limit" ? (
        <UpgradePrompt reason="limit" metric="Publishing signals" />
      ) : null}
      <ModeSelectorMvp value={contentMode} onChange={setContentMode} />

      <TiptapEditor
        key={editorMount.key}
        initialHtml={editorMount.html}
        onHtmlChange={setHtml}
      />

      <MediaUploader
        files={mediaFiles}
        onAdd={(f) => setMediaFiles((prev) => [...prev, f])}
        onRemove={(key) =>
          setMediaFiles((prev) => prev.filter((f) => f.objectKey !== key))
        }
      />

      <VisibilitySelector value={visibility} onChange={setVisibility} />

      <SchedulePicker value={schedule} onChange={setSchedule} />

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={pending || !canPublish}
          className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-10 font-medium text-[var(--color-text-inverse)] disabled:opacity-40"
        >
          {pending
            ? "Sending…"
            : schedule
              ? "Schedule Signal"
              : "Send Signal"}
        </button>
        <AutosaveIndicator savedAt={savedAt} />
      </div>
    </form>
  );
}
