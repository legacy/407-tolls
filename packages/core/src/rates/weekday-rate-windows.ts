import type { RateYear, ResolvedTimeSlot, WeekdayRateWindow } from "../types";
import { getRateSchedule } from "./rate-year";

const MINUTES_PER_DAY = 24 * 60;

/** Find where the upcoming weekday schedule overlaps the selected current window. */
export function getUpcomingWeekdayWindows(
  slot: ResolvedTimeSlot["slot"],
  currentYear: RateYear,
  upcomingYear: RateYear,
): WeekdayRateWindow[] {
  const current = getRateSchedule(currentYear).weekdayWindows;
  const index = current.findIndex(([, candidate]) => candidate === slot);
  if (index < 0) return [];

  const [currentStart] = current[index]!;
  const currentEnd = current[index + 1]?.[0] ?? current[0]![0] + MINUTES_PER_DAY;
  const upcoming = getRateSchedule(upcomingYear).weekdayWindows;
  const overlaps: WeekdayRateWindow[] = [];

  // The first and last boundaries can overlap a window that crosses midnight.
  for (const offset of [-MINUTES_PER_DAY, 0, MINUTES_PER_DAY]) {
    for (const [index, [start, upcomingSlot]] of upcoming.entries()) {
      const end = upcoming[index + 1]?.[0] ?? upcoming[0]![0] + MINUTES_PER_DAY;
      const startMinute = Math.max(currentStart, start + offset);
      const endMinute = Math.min(currentEnd, end + offset);
      if (startMinute < endMinute) overlaps.push({ slot: upcomingSlot, startMinute, endMinute });
    }
  }
  return overlaps;
}
