import { afterEach, expect, it, vi } from "vitest";
import type { CommuteInput } from "../types";
import { computeCommuteEstimate } from "./commute-estimate";

const commute: CommuteInput = {
  route: {
    vehicleClassId: "light",
    entryZone: 1,
    exitZone: 1,
    entryKm: 1,
    exitKm: 2,
    direction: "westbound",
    hasTransponder: true,
  },
  tripType: "round_trip",
  commuteDays: [0, 1, 2, 3, 4, 5, 6],
  goTimeSlot: { dayType: "weekday", slot: "7am" },
  returnTimeSlot: { dayType: "weekday", slot: "330pm" },
  weekendGoTimeSlot: { dayType: "weekend_or_holiday", slot: "10am" },
  weekendReturnTimeSlot: { dayType: "weekend_or_holiday", slot: "7pm" },
};

afterEach(() => vi.unstubAllEnvs());

it.each([
  { year: 2026, weekdayDaysPerYear: 253, weekendDaysPerYear: 112, holidayDaysPerYear: 8 },
  { year: 2027, weekdayDaysPerYear: 254, weekendDaysPerYear: 111, holidayDaysPerYear: 7 },
] as const)("counts every $year commute day across midnight daylight saving changes", ({ year, ...expected }) => {
  vi.stubEnv("TZ", "America/Santiago");
  expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("America/Santiago");

  expect(computeCommuteEstimate(commute, year)).toMatchObject(expected);
});
