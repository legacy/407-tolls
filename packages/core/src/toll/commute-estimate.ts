import type {
  RateYear, CommuteInput, CommuteEstimate, CommuteRateComparison, CommuteRateComparisonChoices, RouteInput, DayOfWeek,
  UpcomingRateChange,
} from "../types";
import { getAllBreakdowns, findBreakdown } from "./toll-cache";
import { flipDirection } from "../geo/direction";
import { isOntarioHolidayDate } from "../rates/holidays";
import { getUpcomingWeekdayWindows } from "../rates/weekday-rate-windows";
import { getRateYear, getVehicleClass } from "../rates";

interface DayCounts {
  weekdayDays: number;
  weekendDays: number;
  holidayDays: number;
}

const commuteDaysCache = new Map<string, DayCounts>();

function countCommuteDays(commuteDays: DayOfWeek[], rateYear: RateYear): DayCounts {
  const key = `${rateYear}:${commuteDays.slice().sort().join(",")}`;
  const cached = commuteDaysCache.get(key);
  if (cached) return cached;

  const daySet = new Set(commuteDays);
  let weekdayDays = 0;
  let weekendDays = 0;
  let holidayDays = 0;

  // Count calendar dates in UTC so local clock shifts cannot skip a day.
  for (
    const date = new Date(Date.UTC(rateYear, 0, 1));
    date.getUTCFullYear() === rateYear;
    date.setUTCDate(date.getUTCDate() + 1)
  ) {
    const dow = date.getUTCDay() as DayOfWeek;
    if (!daySet.has(dow)) continue;

    const isWeekend = dow === 0 || dow === 6;
    const isHoliday = !isWeekend && isOntarioHolidayDate(date.toISOString().slice(0, 10));

    if (isWeekend) {
      weekendDays++;
    } else if (isHoliday) {
      holidayDays++;
      weekendDays++;
    } else {
      weekdayDays++;
    }
  }

  const result = { weekdayDays, weekendDays, holidayDays };
  commuteDaysCache.set(key, result);
  return result;
}

function computeTripCosts(
  input: CommuteInput,
  dayCounts: Pick<DayCounts, "weekdayDays" | "weekendDays">,
  hasTransponder: boolean,
  rateYear: RateYear,
) {
  const route: RouteInput = { ...input.route, hasTransponder };
  const goBreakdowns = getAllBreakdowns(route, rateYear);
  const weekdayGoCostCents = findBreakdown(goBreakdowns, input.goTimeSlot).totalCents;
  const weekendGoCostCents = findBreakdown(goBreakdowns, input.weekendGoTimeSlot).totalCents;

  let weekdayReturnCostCents = 0;
  let weekendReturnCostCents = 0;

  if (input.tripType === "round_trip") {
    const returnRoute: RouteInput = { ...route, direction: flipDirection(route.direction) };
    const returnBreakdowns = getAllBreakdowns(returnRoute, rateYear);
    weekdayReturnCostCents = findBreakdown(returnBreakdowns, input.returnTimeSlot).totalCents;
    weekendReturnCostCents = findBreakdown(
      returnBreakdowns,
      input.weekendReturnTimeSlot,
    ).totalCents;
  }

  const tripYearCents =
    (weekdayGoCostCents + weekdayReturnCostCents) * dayCounts.weekdayDays +
    (weekendGoCostCents + weekendReturnCostCents) * dayCounts.weekendDays;

  const vc = getVehicleClass({ id: route.vehicleClassId, rateYear });
  const monthlyAccountFee = hasTransponder ? 0 : vc.monthlyAccountFeeCents;
  const perYearCents = tripYearCents + monthlyAccountFee * 12;

  return {
    weekdayGoCostCents,
    weekdayReturnCostCents,
    weekendGoCostCents,
    weekendReturnCostCents,
    perYearCents,
    perMonthCents: Math.round(perYearCents / 12),
  };
}

export function computeCommuteEstimate(input: CommuteInput, rateYear = getRateYear()): CommuteEstimate {
  const dayCounts = countCommuteDays(input.commuteDays, rateYear);

  const primary = computeTripCosts(input, dayCounts, input.route.hasTransponder, rateYear);
  const alt = computeTripCosts(input, dayCounts, !input.route.hasTransponder, rateYear);

  return {
    rateYear,
    weekdayGoCostCents: primary.weekdayGoCostCents,
    weekdayReturnCostCents: primary.weekdayReturnCostCents,
    weekendGoCostCents: primary.weekendGoCostCents,
    weekendReturnCostCents: primary.weekendReturnCostCents,
    perMonthCents: primary.perMonthCents,
    perYearCents: primary.perYearCents,
    weekdayDaysPerYear: dayCounts.weekdayDays,
    weekendDaysPerYear: dayCounts.weekendDays,
    holidayDaysPerYear: dayCounts.holidayDays,
    altTransponderMonthCents: alt.perMonthCents,
    transponderSavingsMonthCents: Math.abs(primary.perMonthCents - alt.perMonthCents),
  };
}

export function computeCommuteRateComparison(
  input: CommuteInput,
  current: CommuteEstimate,
  upcoming?: UpcomingRateChange,
): CommuteRateComparison | undefined {
  if (!upcoming || upcoming.year <= current.rateYear) return undefined;

  const { year, effectiveAt } = upcoming;
  // Price the same travel days with the upcoming schedule to isolate the rate change.
  const days = {
    weekdayDays: current.weekdayDaysPerYear,
    weekendDays: current.weekendDaysPerYear,
  };
  const departureWindows = getUpcomingWeekdayWindows(input.goTimeSlot.slot, current.rateYear, year);
  const returnWindows = input.tripType === "round_trip"
    ? getUpcomingWeekdayWindows(input.returnTimeSlot.slot, current.rateYear, year)
    : [];
  const departures = departureWindows.map(({ slot }) => slot);
  const returns = returnWindows.map(({ slot }) => slot);
  if (departures.length === 0 || (input.tripType === "round_trip" && returns.length === 0)) return undefined;

  function quote(nextInput: CommuteInput) {
    const { perMonthCents: nextCents } = computeTripCosts(nextInput, days, input.route.hasTransponder, year);
    return { nextCents, changeCents: nextCents - current.perMonthCents };
  }

  const relevantDepartures = days.weekdayDays > 0 ? departures : departures.slice(0, 1);
  const relevantReturns = days.weekdayDays > 0 ? returns : returns.slice(0, 1);
  const quotes = relevantDepartures.flatMap<CommuteRateComparisonChoices["quotes"][number]>((departure) => {
    const goTimeSlot = { dayType: "weekday", slot: departure } as const;
    if (input.tripType === "one_way") {
      return [{ departure, ...quote({ ...input, goTimeSlot }) }];
    }
    return relevantReturns.map((returnSlot) => ({
      departure,
      returnSlot,
      ...quote({ ...input, goTimeSlot, returnTimeSlot: { dayType: "weekday", slot: returnSlot } }),
    }));
  });
  if (quotes.length === 1) {
    const { nextCents, changeCents } = quotes[0]!;
    return { effectiveAt, nextCents, changeCents };
  }
  return { effectiveAt, departureWindows, returnWindows, quotes };
}
