import type { RouteInput, TimeSlotCost } from "../types";
import { getWeekdaySlotLabel, WEEKEND_SLOT_LABELS } from "../rates/time-slot-labels";
import { getRateYear } from "../rates/rate-year";
import { getAllBreakdowns } from "./toll-cache";

/**
 * Get toll cost for every time slot for the active rate schedule.
 * Reads from the shared cache, same source as calculateToll.
 */
export function computeAllTimeSlotCosts(input: RouteInput): TimeSlotCost[] {
  const rateYear = getRateYear();
  const breakdowns = getAllBreakdowns(input, rateYear);

  return breakdowns.map((b) => ({
    slot: b.timeSlot.slot,
    dayType: b.timeSlot.dayType,
    label: b.timeSlot.dayType === "weekday"
      ? getWeekdaySlotLabel(b.timeSlot.slot, rateYear)
      : WEEKEND_SLOT_LABELS[b.timeSlot.slot],
    totalCents: b.totalCents,
  }));
}
