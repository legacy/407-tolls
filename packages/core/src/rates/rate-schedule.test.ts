import { describe, expect, it } from "vitest";
import {
  DirectionSchema,
  RateYearSchema,
  VehicleClassIdSchema,
  WEEKEND_SLOTS,
  ZONES,
} from "../types";
import { getCommuteCalendar, isOntarioHoliday } from "./holidays";
import { getNextYearStart, getRateSchedule } from "./rate-year";
import { WEEKEND_BOUNDARIES } from "./time-slots";

const feeFields = ["tripChargeCents", "cameraChargeCents", "monthlyAccountFeeCents"] as const;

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
  const weekdaySlots = schedule.weekdayWindows.map(([, slot]) => slot);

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

  it.each(VehicleClassIdSchema.options)("contains every rate and valid fees for %s", (id) => {
    const { rates, ...fees } = schedule.vehicles[id];
    const expectedKeys = DirectionSchema.options.flatMap((direction) =>
      ZONES.flatMap((zone) => [
        ...weekdaySlots.map((slot) => `weekday:${direction}:${slot}:${zone}`),
        ...WEEKEND_SLOTS.map((slot) => `weekend_or_holiday:${direction}:${slot}:${zone}`),
      ]),
    );
    expect(Object.keys(rates).sort()).toEqual(expectedKeys.sort());

    const invalidRates = Object.entries(rates).filter(([, rate]) => !Number.isFinite(rate) || rate < 0);
    expect(invalidRates, "all per-kilometre rates must be finite and nonnegative").toEqual([]);

    for (const fee of feeFields) {
      expect(Object.hasOwn(fees, fee) && Number.isSafeInteger(fees[fee]) && fees[fee] >= 0, fee).toBe(true);
    }
  });
});

it("matches sampled rates and fees published by 407 ETR", () => {
  // https://www.407etr.com/en/rate-chart-light
  expect(getRateSchedule(2026).vehicles.light).toMatchObject({
    rates: { "weekday:westbound:5am:1": 79.13 },
    tripChargeCents: 100,
    cameraChargeCents: 530,
    monthlyAccountFeeCents: 500,
  });

  // https://www.407etr.com/en/2027-rates-and-fees-for-light-vehicles
  expect(getRateSchedule(2027).vehicles.light).toMatchObject({
    rates: {
      "weekday:westbound:5am:1": 94.95,
      "weekday:eastbound:1230pm:9": 91.07,
      "weekend_or_holiday:eastbound:830am:12": 86.28,
    },
    tripChargeCents: 100,
    cameraChargeCents: 540,
    monthlyAccountFeeCents: 510,
  });

  // https://www.407etr.com/en/2027-rates-and-fees-for-motorcycles
  expect(getRateSchedule(2027).vehicles.motorcycle.cameraChargeCents).toBe(0);
  // https://www.407etr.com/en/2027-rates-and-fees-for-heavy-multiple-unit-vehicles
  expect(getRateSchedule(2027).vehicles.heavy_multi.cameraChargeCents).toBe(7000);
});
