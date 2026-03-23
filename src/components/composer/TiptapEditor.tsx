"use client";

import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

interface Props {
  onHtmlChange: (html: string) => void;
  /** Initial HTML when the editor mounts (remount parent with new `key` to reset). */
  initialHtml?: string;
}

export function TiptapEditor({ onHtmlChange, initialHtml = "" }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Placeholder.configure({
        placeholder: "What signal are you sending today?",
      }),
    ],
    content: initialHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "max-w-none min-h-[200px] rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-base)] px-3 py-2 text-[var(--color-text-primary)] focus:outline-none [&_a]:text-[var(--color-brand-primary)] [&_h2]:text-lg [&_h3]:text-base [&_li]:my-1 [&_p]:my-2 [&_ul]:list-disc [&_ol]:list-decimal [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--color-border-brand)] [&_blockquote]:pl-3",
      },
    },
    onUpdate: ({ editor: ed }) => {
      onHtmlChange(ed.getHTML());
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[200px] animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-overlay)]" />
    );
  }

  return <EditorContent editor={editor} />;
}
