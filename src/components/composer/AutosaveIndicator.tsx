"use client";

import { useEffect, useState } from "react";

interface AutosaveIndicatorProps {
  savedAt: Date | null;
}

export function AutosaveIndicator({ savedAt }: AutosaveIndicatorProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!savedAt) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 2000);
    return () => clearTimeout(t);
  }, [savedAt]);

  if (!visible) return null;

  return (
    <span className="text-xs text-[var(--color-text-tertiary)] transition-opacity duration-500">
      Saved
    </span>
  );
}
