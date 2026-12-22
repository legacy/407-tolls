import type { RateYear, WeekdaySlot, WeekendSlot } from "../types";
import { getRateSchedule } from "./rate-year";

export const WEEKEND_SLOT_LABELS: Readonly<Record<WeekendSlot, string>> = {
  "830am": "8:30am - 10:00am",
  "10am": "10:00am - 7:00pm",
  "7pm": "7:00pm - 9:00pm",
  "9pm": "9:00pm - 8:30am",
};

function formatMinute(minute: number): string {
  const hour = Math.floor((minute % 1440) / 60);
  return `${hour % 12 || 12}:${String(minute % 60).padStart(2, "0")}${hour < 12 ? "am" : "pm"}`;
}

export function formatTimeWindow(startMinute: number, endMinute: number): string {
  return `${formatMinute(startMinute)} - ${formatMinute(endMinute)}`;
}

export function getWeekdaySlotLabel(slot: WeekdaySlot, rateYear: RateYear): string {
  const { weekdayWindows } = getRateSchedule(rateYear);
  const index = weekdayWindows.findIndex(([, windowSlot]) => windowSlot === slot);
  if (index === -1) return slot;
  const [start] = weekdayWindows[index]!;
  const [end] = weekdayWindows[(index + 1) % weekdayWindows.length]!;
  return formatTimeWindow(start, end);
}
