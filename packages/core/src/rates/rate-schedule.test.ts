import { describe, expect, it } from "vitest";
import { RateYearSchema, WEEKEND_SLOTS } from "../types";
import { getCommuteCalendar, isOntarioHoliday } from "./holidays";
import { getNextYearStart, getRateSchedule } from "./rate-year";
import { WEEKEND_BOUNDARIES } from "./time-slots";

function expectValidWindows(windows: readonly (readonly [number, string])[]) {
  const slots = windows.map(([, slot]) => slot);
  const minutes = windows.map(([minute]) => minute);
  expect(new Set(slots).size, "unique slot names").toBe(slots.length);
  expect(slots.at(-1), "overnight slot used before the first window").toBe("9pm");
  expect(minutes.every((minute) => Number.isInteger(minute) && minute >= 0 && minute < 1440)).toBe(true);
  expect(minutes.every((minute, index) => index === 0 || minute > minutes[index - 1]!)).toBe(true);
}

it("covers every weekend slot with an ordered time window", () => {
  expectValidWindows(WEEKEND_BOUNDARIES);
  expect(WEEKEND_BOUNDARIES.map(([, slot]) => slot)).toEqual(WEEKEND_SLOTS);
});

describe.each(RateYearSchema.options.map((schema) => schema.value))("%i rate schedule", (year) => {
  const schedule = getRateSchedule(year);

  it("starts at local New Year and defines valid weekday windows", () => {
    expect(schedule.year).toBe(year);
    expect(schedule.effectiveAt).toBe(getNextYearStart(year - 1));
    expectValidWindows(schedule.weekdayWindows);
  });

  it("has calendar entries for the fixed-date holidays used in commute estimates", () => {
    expect(getCommuteCalendar(year).statutoryHolidays).toBe(9);
    const holidays = [
      new Date(year, 0, 1),
      new Date(year, 6, 1),
      new Date(year, 11, 25),
      new Date(year, 11, 26),
    ];
    for (const date of holidays) {
      expect(isOntarioHoliday(date), date.toDateString()).toBe(true);
    }
  });
});
