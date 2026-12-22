import type { RateYear, ResolvedTimeSlot, WeekendSlot } from "../types";
import { getDayType } from "./holidays";
import { getRateSchedule, getRateYear, TOLL_TIME_ZONE } from "./rate-year";

export const WEEKEND_BOUNDARIES: ReadonlyArray<
  readonly [minutesAfterMidnight: number, slot: WeekendSlot]
> = [
  [8 * 60 + 30, "830am"],
  [10 * 60, "10am"],
  [19 * 60, "7pm"],
  [21 * 60, "9pm"],
];

export function isAvailableSlot(timeSlot: ResolvedTimeSlot, rateYear: RateYear): boolean {
  return timeSlot.dayType === "weekend_or_holiday" ||
    getRateSchedule(rateYear).weekdayWindows.some(([, slot]) => slot === timeSlot.slot);
}

/**
 * Binary search: find the rightmost boundary whose minute value <= input.
 * Returns the associated slot, or the overnight default if before all boundaries.
 *
 * Time:  O(log n)
 * Space: O(1)
 */
function findSlot<T>(boundaries: ReadonlyArray<readonly [number, T]>, minutes: number, overnight: T): T {
  if (minutes < boundaries[0]![0]) return overnight;

  let lo = 0;
  let hi = boundaries.length - 1;
  let result = 0;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (boundaries[mid]![0] <= minutes) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  return boundaries[result]![1];
}

const torontoTime = new Intl.DateTimeFormat("en-CA", {
  timeZone: TOLL_TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

export function resolveTimeSlot(date: Date): ResolvedTimeSlot {
  const parts = torontoTime.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((entry) => entry.type === type)?.value);
  const minutes = part("hour") * 60 + part("minute");
  const dayType = getDayType(new Date(part("year"), part("month") - 1, part("day"), 12));

  if (dayType === "weekend_or_holiday") {
    return { dayType, slot: findSlot(WEEKEND_BOUNDARIES, minutes, "9pm") };
  }
  const { weekdayWindows } = getRateSchedule(getRateYear(date.getTime()));
  return { dayType, slot: findSlot(weekdayWindows, minutes, "9pm") };
}
