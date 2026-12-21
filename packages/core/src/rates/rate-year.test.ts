import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateToll } from "../toll/toll-calculator";
import { computeCommuteEstimate } from "../toll/commute-estimate";
import { computeAllTimeSlotCosts } from "../toll/compute-all-time-slots";
import type { RouteInput } from "../types";
import { getNextRateSchedule, getRateNotice, getNextYearStart, getRateYear, getCalendarYear } from "./rate-year";
import { resolveTimeSlot } from "./time-slots";
import { getVehicleClass, VEHICLE_CLASSES } from "./vehicle-registry";

const RATE_CHANGE_AT = Date.parse("2027-01-01T05:00:00Z");

const route: RouteInput = {
  vehicleClassId: "light",
  entryZone: 1,
  exitZone: 1,
  entryKm: 1,
  exitKm: 2,
  direction: "westbound",
  hasTransponder: false,
};

afterEach(() => vi.useRealTimers());

describe("2027 rate rollover", () => {
  it("opens the annual notice at local midnight on December 1", () => {
    const decemberStart = Date.parse("2026-12-01T05:00:00Z");
    expect(getRateNotice(decemberStart - 1)?.visible).toBe(false);
    expect(getRateNotice(decemberStart)?.visible).toBe(true);
    expect(getRateNotice(RATE_CHANGE_AT - 1)?.schedule.year).toBe(2027);
    expect(getRateNotice(RATE_CHANGE_AT)).toBeUndefined();
  });

  it("switches cached prices, fees and time windows at Toronto midnight", () => {
    vi.useFakeTimers();
    vi.setSystemTime(RATE_CHANGE_AT - 1);
    const trip = { ...route, timeSlot: { dayType: "weekday", slot: "5am" } } as const;

    expect(getRateYear()).toBe(2026);
    expect(calculateToll(trip)).toMatchObject({ rateYear: 2026, tollCents: 79, cameraChargeCents: 530 });
    expect(computeAllTimeSlotCosts(route)).toHaveLength(12);

    vi.setSystemTime(RATE_CHANGE_AT);
    expect(getRateYear()).toBe(2027);
    expect(calculateToll(trip)).toMatchObject({ rateYear: 2027, tollCents: 95, cameraChargeCents: 540 });
    expect(computeAllTimeSlotCosts(route)).toHaveLength(13);
  });

  it("uses the January 1 holiday and resolves the new weekday boundary in Toronto", () => {
    expect(resolveTimeSlot(new Date(RATE_CHANGE_AT))).toEqual({
      dayType: "weekend_or_holiday",
      slot: "9pm",
    });
    expect(resolveTimeSlot(new Date("2027-01-04T17:29:59Z")).slot).toBe("1030am");
    expect(resolveTimeSlot(new Date("2027-01-04T17:30:00Z")).slot).toBe("1230pm");
    expect(resolveTimeSlot(new Date("2026-12-21T17:30:00Z")).slot).toBe("1030am");
  });

  it("recomputes the commute calendar and monthly fee for the new year", () => {
    vi.useFakeTimers();
    const commute = {
      route,
      tripType: "one_way",
      commuteDays: [5],
      goTimeSlot: { dayType: "weekday", slot: "5am" },
      weekendGoTimeSlot: { dayType: "weekend_or_holiday", slot: "9pm" },
    } satisfies Parameters<typeof computeCommuteEstimate>[0];

    vi.setSystemTime(RATE_CHANGE_AT - 1);
    const oldEstimate = computeCommuteEstimate(commute);
    expect(oldEstimate.holidayDaysPerYear).toBe(2);

    vi.setSystemTime(RATE_CHANGE_AT);
    const estimate = computeCommuteEstimate(commute);
    expect(estimate.rateYear).toBe(2027);
    expect(estimate.holidayDaysPerYear).toBe(2);
    expect(estimate.weekdayDaysPerYear).toBe(oldEstimate.weekdayDaysPerYear + 1);
    expect(estimate.perYearCents).toBe(
      estimate.weekdayDaysPerYear * estimate.weekdayGoCostCents +
      estimate.weekendDaysPerYear * estimate.weekendGoCostCents +
      12 * 510,
    );
  });

  it("keeps the last published schedule when the calendar rolls into an unconfigured year", () => {
    vi.useFakeTimers();
    const lastPublishedYear = getRateYear(Infinity);
    const nextNewYear = getNextYearStart(lastPublishedYear);
    vi.setSystemTime(nextNewYear - 1);
    expect(getCalendarYear()).toBe(lastPublishedYear);
    const trip = { ...route, timeSlot: { dayType: "weekday", slot: "5am" } } as const;
    const lastPublishedEstimate = calculateToll(trip);

    vi.setSystemTime(nextNewYear);
    expect(getCalendarYear()).toBe(lastPublishedYear + 1);
    expect(getRateYear()).toBe(lastPublishedYear);
    expect(getNextRateSchedule()).toBeUndefined();
    expect(calculateToll(trip)).toEqual(lastPublishedEstimate);
  });

  it("has 312 published rates for each class and applies class-specific camera fees", () => {
    for (const { id } of VEHICLE_CLASSES) {
      expect(Object.keys(getVehicleClass({ id, rateYear: 2027 }).rates)).toHaveLength(312);
    }
    expect(getVehicleClass({ id: "motorcycle", rateYear: 2027 }).cameraChargeCents).toBe(0);
    expect(getVehicleClass({ id: "heavy_multi", rateYear: 2027 }).cameraChargeCents).toBe(7000);
  });
});
