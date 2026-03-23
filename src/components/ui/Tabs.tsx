"use client";

import { useState, type ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  tabs: TabItem[];
  defaultTab?: string;
  onChange?: (id: string) => void;
}

export function Tabs({ tabs, defaultTab, onChange }: TabsProps) {
  const [activeId, setActiveId] = useState(defaultTab ?? tabs[0]?.id ?? "");
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];

  const handleSelect = (id: string) => {
    setActiveId(id);
    onChange?.(id);
  };

  return (
    <div>
      <div
        className="flex gap-1 border-b border-[var(--color-border-default)]"
        role="tablist"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === activeId}
            onClick={() => handleSelect(tab.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              tab.id === activeId
                ? "text-[var(--color-brand-primary)] border-b-2 border-[var(--color-brand-primary)]"
                : "text-[var(--color-text-tertiary)] hover:text-[var(--color-text-secondary)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="pt-4" role="tabpanel">
        {active?.content}
      </div>
    </div>
  );
}
