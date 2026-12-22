import { z } from "zod";
import {
  getRateYear,
  isAvailableSlot,
  ResolvedTimeSlotSchema,
  type RateYear,
} from "@407-tolls/core";
import type { Query } from "./types";
import { resolveSlugRoute } from "./slugs";
import { resolveQuoteRoute } from "./quote-input";
import { quoteInputFailure } from "./quote-input-failure";

const tripQuery = z.object({
  day: z.enum(["weekday", "weekend"]).default("weekday"),
  slot: z.string().optional(),
});

function resolveTripTime(day: "weekday" | "weekend", slot: unknown, rateYear: RateYear) {
  const isWeekend = day === "weekend";
  const time = ResolvedTimeSlotSchema.safeParse({
    dayType: isWeekend ? "weekend_or_holiday" : "weekday",
    slot,
  });
  return time.success && isAvailableSlot(time.data, rateYear) ? time.data : undefined;
}

export function getSavedTripSelection(query: Query, rateYear: RateYear) {
  const day = tripQuery.shape.day.safeParse(query.day).data ?? "weekday";
  return {
    dayType: day === "weekend" ? "weekend_or_holiday" : "weekday",
    timeSlot: resolveTripTime(day, query.slot ?? (day === "weekend" ? "10am" : "7am"), rateYear),
  } as const;
}

export function resolveTripInput(entryId: string, exitId: string, query: Query, rateYear = getRateYear()) {
  const route = resolveQuoteRoute(entryId, exitId, query);
  if (!route.ok) return route;

  const selection = tripQuery.safeParse(query);
  if (!selection.success) {
    return quoteInputFailure("Choose a valid day and time window.");
  }

  const { day, slot } = selection.data;
  const timeSlot = resolveTripTime(day, slot ?? (day === "weekend" ? "10am" : "7am"), rateYear);
  if (!timeSlot) {
    return quoteInputFailure("That time window is unavailable. Choose another time.");
  }

  return {
    ...route,
    entryId,
    exitId,
    timeSlot,
    rateYear,
  };
}

export function buildTripInput(routeParam: string, query: Query, rateYear = getRateYear()) {
  const route = resolveSlugRoute(routeParam);
  return route ? { ...resolveTripInput(route.entryId, route.exitId, query, rateYear), ...route } : null;
}
