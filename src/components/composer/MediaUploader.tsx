"use client";

import { useRef, useState } from "react";

export interface MediaFile {
  objectKey: string;
  previewUrl: string;
  mimeType: string;
  name: string;
}

interface MediaUploaderProps {
  files: MediaFile[];
  onAdd: (file: MediaFile) => void;
  onRemove: (objectKey: string) => void;
}

const ACCEPTED = ".jpg,.jpeg,.png,.webp,.mp4,.webm,.mp3,.m4a,.wav";
const MAX_SIZE_MB = 100;

export function MediaUploader({ files, onAdd, onRemove }: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFiles(fileList: FileList) {
    setError(null);
    const file = fileList[0];
    if (!file) return;

    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`File too large — ${MAX_SIZE_MB}MB max`);
      return;
    }

    setUploading(true);
    try {
      const res = await fetch("/api/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "Upload failed");
      }

      const { uploadUrl, objectKey } = (await res.json()) as {
        uploadUrl: string;
        objectKey: string;
      };

      await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      const previewUrl = URL.createObjectURL(file);
      onAdd({ objectKey, previewUrl, mimeType: file.type, name: file.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((f) => (
            <div key={f.objectKey} className="group relative">
              {f.mimeType.startsWith("image/") && (
                <img
                  src={f.previewUrl}
                  alt={f.name}
                  className="h-20 w-20 rounded-[var(--radius-md)] border border-[var(--color-border-default)] object-cover"
                />
              )}
              {f.mimeType.startsWith("video/") && (
                <div className="flex h-20 w-20 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] text-xs text-[var(--color-text-tertiary)]">
                  Video
                </div>
              )}
              {f.mimeType.startsWith("audio/") && (
                <div className="flex h-20 w-24 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-2 text-center text-xs text-[var(--color-text-tertiary)]">
                  {f.name}
                </div>
              )}
              <button
                type="button"
                onClick={() => onRemove(f.objectKey)}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-text-primary)] text-xs text-[var(--color-text-inverse)] opacity-0 transition-opacity group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading || files.length >= 10}
          className="text-sm text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-primary)] disabled:opacity-40"
        >
          {uploading ? "Uploading…" : "+ Add media"}
        </button>
        {error && (
          <p className="text-sm text-[var(--color-text-secondary)]">{error}</p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => e.target.files && handleFiles(e.target.files)}
      />
    </div>
  );
}
