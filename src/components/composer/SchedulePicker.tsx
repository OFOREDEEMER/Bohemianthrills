"use client";

import { useState } from "react";
import { TIME_SLOTS, type TimeSlot } from "@/lib/schedule";

interface SchedulePickerProps {
  value: { date: string; slot: TimeSlot } | null;
  onChange: (value: { date: string; slot: TimeSlot } | null) => void;
}

export function SchedulePicker({ value, onChange }: SchedulePickerProps) {
  const [enabled, setEnabled] = useState(!!value);

  const today = new Date().toISOString().split("T")[0]!;

  function toggle() {
    if (enabled) {
      setEnabled(false);
      onChange(null);
    } else {
      setEnabled(true);
      onChange({ date: today, slot: "morning" });
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={toggle}
        className="flex items-center gap-2 text-sm text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-primary)]"
      >
        <span
          className={`flex h-4 w-4 items-center justify-center rounded border text-xs ${
            enabled
              ? "border-[var(--color-text-primary)] bg-[var(--color-text-primary)] text-[var(--color-text-inverse)]"
              : "border-[var(--color-border-default)]"
          }`}
        >
          {enabled ? "✓" : ""}
        </span>
        Schedule for later
      </button>

      {enabled && (
        <div className="flex flex-wrap gap-3">
          <input
            type="date"
            min={today}
            value={value?.date ?? today}
            onChange={(e) =>
              onChange({
                date: e.target.value,
                slot: value?.slot ?? "morning",
              })
            }
            className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-surface-overlay)] px-3 py-1.5 text-sm text-[var(--color-text-primary)]"
          />
          <div className="flex gap-2">
            {(Object.keys(TIME_SLOTS) as TimeSlot[]).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() =>
                  onChange({ date: value?.date ?? today, slot })
                }
                className={[
                  "rounded-full px-3 py-1 text-sm transition-colors",
                  value?.slot === slot
                    ? "bg-[var(--color-text-primary)] text-[var(--color-text-inverse)]"
                    : "border border-[var(--color-border-default)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]",
                ].join(" ")}
              >
                {TIME_SLOTS[slot].label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
