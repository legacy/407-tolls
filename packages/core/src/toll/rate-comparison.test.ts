import { describe, expect, it } from "vitest";
import { getRateYear, getUpcomingRateChange } from "../rates/rate-year";
import { getUpcomingWeekdayWindows } from "../rates/weekday-rate-windows";
import type { CommuteInput, TollInput } from "../types";
import { computeCommuteEstimate, computeCommuteRateComparison } from "./commute-estimate";
import { calculateToll, computeTripRateComparison } from "./toll-calculator";

const effectiveAt = Date.parse("2027-01-01T05:00:00Z");
const trip: TollInput = {
  vehicleClassId: "light",
  entryZone: 1,
  exitZone: 1,
  entryKm: 1,
  exitKm: 2,
  direction: "westbound",
  hasTransponder: false,
  timeSlot: { dayType: "weekday", slot: "5am" },
};
const commute: CommuteInput = {
  route: trip,
  tripType: "one_way",
  commuteDays: [5],
  goTimeSlot: trip.timeSlot,
  weekendGoTimeSlot: { dayType: "weekend_or_holiday", slot: "9pm" },
};

describe("upcoming rate comparison", () => {
  it("keeps the overnight window contiguous across midnight", () => {
    expect(getUpcomingWeekdayWindows("9pm", 2026, 2027)).toEqual([
      { slot: "9pm", startMinute: 1260, endMinute: 1740 },
    ]);
  });

  it("compares complete trip totals in cents, including the camera charge", () => {
    const estimate = calculateToll(trip, 2026);
    const comparison = computeTripRateComparison(trip, estimate, getUpcomingRateChange(effectiveAt - 1));

    expect(estimate.totalCents).toBe(709);
    expect(comparison).toEqual({ effectiveAt, nextCents: 735, changeCents: 26 });
  });

  it("uses the same travel days for both monthly prices, with each schedule's account fee", () => {
    const estimate = computeCommuteEstimate(commute, 2026);
    const nextYearEstimate = computeCommuteEstimate(commute, 2027);
    const comparison = computeCommuteRateComparison(commute, estimate, getUpcomingRateChange(effectiveAt - 1));

    expect(estimate.weekdayDaysPerYear).toBe(50);
    expect(estimate.holidayDaysPerYear).toBe(2);
    expect(nextYearEstimate.weekdayDaysPerYear).toBe(51);
    // Current: (50 × $7.09 + 2 × $6.81) / 12 + $5.00.
    expect(estimate.perMonthCents).toBe(3568);
    // Upcoming: (50 × $7.35 + 2 × $6.96) / 12 + $5.10.
    expect(comparison).toEqual({ effectiveAt, nextCents: 3689, changeCents: 121 });
  });

  it("quotes both January windows within a single December trip window", () => {
    const middayTrip: TollInput = {
      ...trip,
      direction: "eastbound",
      entryZone: 12,
      exitZone: 12,
      entryKm: 100.11,
      exitKm: 107.964,
      hasTransponder: true,
      timeSlot: { dayType: "weekday", slot: "1030am" },
    };
    const current = calculateToll(middayTrip, 2026);
    const comparison = computeTripRateComparison(middayTrip, current, getUpcomingRateChange(effectiveAt - 1));

    expect(current.totalCents).toBe(712);
    expect(comparison).toEqual({
      effectiveAt,
      windows: [
        { slot: "1030am", startMinute: 630, endMinute: 750, nextCents: 779, changeCents: 67 },
        { slot: "1230pm", startMinute: 750, endMinute: 870, nextCents: 803, changeCents: 91 },
      ],
    });
  });

  it("makes both split commute legs selectable and keeps the current travel days in each quote", () => {
    const midday = { dayType: "weekday", slot: "1030am" } as const;
    const middayCommute: CommuteInput = {
      ...commute,
      tripType: "round_trip",
      goTimeSlot: midday,
      returnTimeSlot: midday,
      weekendReturnTimeSlot: commute.weekendGoTimeSlot,
    };
    const estimate = computeCommuteEstimate(middayCommute, 2026);
    const upcoming = getUpcomingRateChange(effectiveAt - 1);
    const comparison = computeCommuteRateComparison(middayCommute, estimate, upcoming);
    expect(comparison).toMatchObject({
      departureWindows: [{ slot: "1030am" }, { slot: "1230pm" }],
      returnWindows: [{ slot: "1030am" }, { slot: "1230pm" }],
    });
    if (!comparison || !("quotes" in comparison)) throw new Error("Expected selectable January windows");
    expect(comparison.quotes.map(({ departure, returnSlot }) => [departure, returnSlot])).toEqual([
      ["1030am", "1030am"], ["1030am", "1230pm"], ["1230pm", "1030am"], ["1230pm", "1230pm"],
    ]);

    const weekendCommute = { ...middayCommute, commuteDays: [6] } satisfies CommuteInput;
    const weekendEstimate = computeCommuteEstimate(weekendCommute, 2026);
    expect(computeCommuteRateComparison(weekendCommute, weekendEstimate, upcoming)).toHaveProperty("nextCents");
  });

  it("drops both comparisons as soon as the upcoming schedule becomes active", () => {
    const year = getRateYear(effectiveAt);
    const upcoming = getUpcomingRateChange(effectiveAt);
    const tripEstimate = calculateToll(trip, year);
    const commuteEstimate = computeCommuteEstimate(commute, year);

    expect(tripEstimate.totalCents).toBe(735);
    expect(commuteEstimate.rateYear).toBe(2027);
    expect(computeTripRateComparison(trip, tripEstimate, upcoming)).toBeUndefined();
    expect(computeCommuteRateComparison(commute, commuteEstimate, upcoming)).toBeUndefined();
  });
});
