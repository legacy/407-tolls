import type { RateYear, TollBreakdown, TollInput, TripRateComparison, UpcomingRateChange } from "../types";
import { getUpcomingWeekdayWindows } from "../rates/weekday-rate-windows";
import { getAllBreakdowns, findBreakdown } from "./toll-cache";

/**
 * Calculate toll for a specific route and time slot.
 * Pulls from the shared cache. First call computes all slots for the active schedule,
 * subsequent calls for the same route are a Map lookup.
 */
export function calculateToll(input: TollInput, rateYear?: RateYear): TollBreakdown {
  return findBreakdown(getAllBreakdowns(input, rateYear), input.timeSlot);
}

export function computeTripRateComparison(
  input: TollInput,
  current: TollBreakdown,
  upcoming?: UpcomingRateChange,
): TripRateComparison | undefined {
  if (!upcoming || upcoming.year <= current.rateYear) return undefined;

  const { year, effectiveAt } = upcoming;
  if (input.timeSlot.dayType === "weekend_or_holiday") {
    const nextCents = calculateToll(input, year).totalCents;
    return { effectiveAt, nextCents, changeCents: nextCents - current.totalCents };
  }

  const windows = getUpcomingWeekdayWindows(input.timeSlot.slot, current.rateYear, year).map((window) => {
    const nextCents = calculateToll({ ...input, timeSlot: { dayType: "weekday", slot: window.slot } }, year).totalCents;
    return { ...window, nextCents, changeCents: nextCents - current.totalCents };
  });
  if (windows.length === 0) return undefined;
  if (windows.length > 1) return { effectiveAt, windows };
  const { nextCents, changeCents } = windows[0]!;
  return { effectiveAt, nextCents, changeCents };
}
