export type TimeSlot = "morning" | "afternoon" | "evening";

export const TIME_SLOTS: Record<TimeSlot, { label: string; hour: number }> = {
  morning: { label: "Morning", hour: 9 },
  afternoon: { label: "Afternoon", hour: 13 },
  evening: { label: "Evening", hour: 19 },
};

/**
 * Given a date string (YYYY-MM-DD) and a time slot,
 * returns a Date object at the correct local time.
 */
export function buildScheduledDate(date: string, slot: TimeSlot): Date {
  const { hour } = TIME_SLOTS[slot];
  const d = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`);
  return d;
}
