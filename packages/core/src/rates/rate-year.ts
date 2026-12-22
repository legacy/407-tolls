import type { RateYear, UpcomingRateChange, VehicleClassId, VehicleRates, WeekdaySlot } from "../types";
import { vehicleRates2026 } from "./vehicles/2026";
import { vehicleRates2027 } from "./vehicles/2027";

type WeekdayWindow = readonly [startMinute: number, slot: WeekdaySlot];

interface RateSchedule {
  year: RateYear;
  effectiveAt: number;
  weekdayWindows: readonly WeekdayWindow[];
  vehicles: Readonly<Record<VehicleClassId, VehicleRates>>;
  transponderLease: { monthlyCents: number; annualCents: number };
}

const morning = [
  [300, "5am"],
  [420, "7am"],
  [570, "930am"],
  [630, "1030am"],
] as const satisfies readonly WeekdayWindow[];

const afternoonAndEvening = [
  [870, "230pm"],
  [930, "330pm"],
  [1080, "6pm"],
  [1260, "9pm"],
] as const satisfies readonly WeekdayWindow[];

// Effective instants come from the published schedules. January 1 is EST in Toronto.
const schedulesByYear: { [Year in RateYear]: RateSchedule & { year: Year } } = {
  2026: {
    year: 2026,
    effectiveAt: Date.parse("2026-01-01T00:00:00-05:00"),
    weekdayWindows: [...morning, ...afternoonAndEvening],
    vehicles: vehicleRates2026,
    transponderLease: { monthlyCents: 500, annualCents: 3150 },
  },
  2027: {
    year: 2027,
    effectiveAt: Date.parse("2027-01-01T00:00:00-05:00"),
    weekdayWindows: [...morning, [750, "1230pm"], ...afternoonAndEvening],
    vehicles: vehicleRates2027,
    transponderLease: { monthlyCents: 510, annualCents: 3250 },
  },
};

const schedules = Object.values(schedulesByYear).sort((a, b) => a.effectiveAt - b.effectiveAt);
const newestFirst = [...schedules].reverse();
export const TOLL_TIME_ZONE = "America/Toronto";

const calendarYearFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TOLL_TIME_ZONE,
  year: "numeric",
});

export function getRateSchedule(year: RateYear): RateSchedule {
  return schedulesByYear[year];
}

export function getRateYear(timestamp = Date.now()): RateYear {
  return (newestFirst.find((schedule) => schedule.effectiveAt <= timestamp) ?? schedules[0]!).year;
}

export function getNextRateSchedule(timestamp = Date.now()): RateSchedule | undefined {
  return schedules.find((schedule) => schedule.effectiveAt > timestamp);
}

export function getRateNotice(timestamp = Date.now()) {
  const schedule = getNextRateSchedule(timestamp);
  if (!schedule) return undefined;

  // December 1 at the highway falls in Eastern Standard Time.
  const startsAt = Date.parse(`${schedule.year - 1}-12-01T00:00:00-05:00`);
  return { schedule, startsAt, visible: timestamp >= startsAt };
}

export function getUpcomingRateChange(timestamp = Date.now()): UpcomingRateChange | undefined {
  const notice = getRateNotice(timestamp);
  if (!notice?.visible) return undefined;
  const { year, effectiveAt } = notice.schedule;
  return { year, effectiveAt };
}

/** Calendar year at the highway, independent of the visitor’s time zone. */
export function getCalendarYear(timestamp = Date.now()): number {
  return Number(calendarYearFormat.format(timestamp));
}

export function getNextYearStart(calendarYear: number): number {
  // The highway is on Eastern Standard Time on January 1.
  return Date.parse(`${calendarYear + 1}-01-01T00:00:00-05:00`);
}

export function getWeekdaySlots(rateYear: RateYear): WeekdaySlot[] {
  return getRateSchedule(rateYear).weekdayWindows.map(([, slot]) => slot);
}
