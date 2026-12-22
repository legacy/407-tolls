import { z } from "zod";
import {
  WeekdaySlotSchema,
  WeekendSlotSchema,
  getRateYear,
  isAvailableSlot,
  type CommuteSchedule,
  type DayOfWeek,
  type RateYear,
} from "@407-tolls/core";
import type { Query } from "./types";
import { resolveSlugRoute } from "./slugs";
import { resolveQuoteRoute } from "./quote-input";
import { quoteInputFailure } from "./quote-input-failure";

const commuteType = z.enum(["one_way", "round_trip"]).default("round_trip");
const commuteDays = z.string().regex(/^[0-6](,[0-6])*$/).default("1,2,3,4,5").transform((value) =>
  // The schema permits only comma-separated digits from 0 to 6.
  [...new Set(value.split(",").map(Number))] as DayOfWeek[],
);
const commuteFields = {
  days: commuteDays,
  departure: WeekdaySlotSchema.default("7am"),
  weekendDeparture: WeekendSlotSchema.default("10am"),
};
const returnFields = {
  return: WeekdaySlotSchema.default("330pm"),
  weekendReturn: WeekendSlotSchema.default("7pm"),
};

const commuteQuery = z.discriminatedUnion("tripType", [
  z.object({ tripType: z.literal("one_way"), ...commuteFields }),
  z.object({
    tripType: z.literal("round_trip"),
    ...commuteFields,
    ...returnFields,
  }),
]);

export function getSavedCommuteTripType(query: Query) {
  return commuteType.safeParse(query.tripType).data ?? "round_trip";
}

export function getSavedCommuteSelection(query: Query, rateYear: RateYear) {
  const departure = commuteFields.departure.safeParse(query.departure).data;
  const returnSlot = returnFields.return.safeParse(query.return).data;
  return {
    tripType: getSavedCommuteTripType(query),
    days: commuteDays.safeParse(query.days).data ?? commuteDays.parse(undefined),
    departure: departure && isAvailableSlot({ dayType: "weekday", slot: departure }, rateYear) ? departure : "",
    returnSlot: returnSlot && isAvailableSlot({ dayType: "weekday", slot: returnSlot }, rateYear) ? returnSlot : "",
    weekendDeparture: commuteFields.weekendDeparture.safeParse(query.weekendDeparture).data ?? "",
    weekendReturn: returnFields.weekendReturn.safeParse(query.weekendReturn).data ?? "",
  } as const;
}

export function resolveCommuteInput(entryId: string, exitId: string, query: Query, rateYear = getRateYear()) {
  const route = resolveQuoteRoute(entryId, exitId, query);
  if (!route.ok) return route;

  const selection = commuteQuery.safeParse({ ...query, tripType: query.tripType ?? "round_trip" });
  if (!selection.success) {
    return quoteInputFailure("Choose valid commute days and time windows.");
  }

  const fields = selection.data;
  const departure = {
    goTimeSlot: { dayType: "weekday", slot: fields.departure },
    weekendGoTimeSlot: { dayType: "weekend_or_holiday", slot: fields.weekendDeparture },
    commuteDays: fields.days,
  } as const;

  const schedule: CommuteSchedule = fields.tripType === "round_trip"
    ? {
        ...departure,
        tripType: "round_trip",
        returnTimeSlot: { dayType: "weekday", slot: fields.return },
        weekendReturnTimeSlot: { dayType: "weekend_or_holiday", slot: fields.weekendReturn },
      }
    : { ...departure, tripType: "one_way" };

  if (
    !isAvailableSlot(schedule.goTimeSlot, rateYear) ||
    (schedule.tripType === "round_trip" && !isAvailableSlot(schedule.returnTimeSlot, rateYear))
  ) {
    return quoteInputFailure("That commute time window is unavailable. Choose another time.");
  }

  return {
    ...route,
    entryId,
    exitId,
    rateYear,
    schedule,
    commuteInput: { ...schedule, route: route.route },
  };
}

export function buildCommuteInput(routeParam: string, query: Query, rateYear = getRateYear()) {
  const route = resolveSlugRoute(routeParam);
  return route ? { ...resolveCommuteInput(route.entryId, route.exitId, query, rateYear), ...route } : null;
}
