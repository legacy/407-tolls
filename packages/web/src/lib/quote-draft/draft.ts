import { z } from "zod";
import {
  DayTypeSchema,
  TripTypeSchema,
  VehicleClassIdSchema,
  WeekdaySlotSchema,
  WeekendSlotSchema,
  getWeekdaySlots,
  resolveTimeSlot,
  type RateYear,
} from "@407-tolls/core";
import { getSavedCommuteSelection } from "../build-commute-input";
import { getSavedTripSelection } from "../build-trip-input";
import { getInterchangeById } from "../load-toll-points";
import { getSavedQuoteOptions, searchParamsToQuery } from "../quote-input";

// A cleared selection is a valid part of an unfinished quote.
const interchangeSelection = z.string().refine(id => id === "" || getInterchangeById(id) !== undefined);

export const quotePreferencesSchema = z.object({
  entryId: interchangeSelection,
  exitId: interchangeSelection,
  vehicleClassId: VehicleClassIdSchema,
  vehicleTransponder: z.boolean(),
  motorcycleAccount: z.boolean(),
});

const weekdaySlot = WeekdaySlotSchema.or(z.literal(""));
const weekendSlot = WeekendSlotSchema.or(z.literal(""));
const commuteDay = z.literal([0, 1, 2, 3, 4, 5, 6]);

export const quoteDraftSchema = quotePreferencesSchema.extend({
  mode: z.enum(["single", "commute"]),
  dayType: DayTypeSchema,
  weekdaySlot,
  weekendSlot,
  tripType: TripTypeSchema,
  commuteDays: z.array(commuteDay).min(1).max(7),
  goWeekdaySlot: weekdaySlot,
  returnWeekdaySlot: weekdaySlot,
  goWeekendSlot: weekendSlot,
  returnWeekendSlot: weekendSlot,
});

export type QuotePreferences = z.infer<typeof quotePreferencesSchema>;
export type QuoteDraft = z.infer<typeof quoteDraftSchema>;

export function getDraftTransponder(draft: QuoteDraft): boolean {
  return draft.vehicleClassId === "motorcycle"
    ? draft.mode === "commute" && draft.motorcycleAccount
    : draft.vehicleTransponder;
}

export function getLinkedPreferences(search: string): Partial<QuotePreferences> {
  const params = new URLSearchParams(search);
  const query = searchParamsToQuery(params);
  const { vehicleClassId, hasTransponder } = getSavedQuoteOptions(query);

  return {
    ...(query.entry !== undefined && { entryId: typeof query.entry === "string" ? query.entry : "" }),
    ...(query.exit !== undefined && { exitId: typeof query.exit === "string" ? query.exit : "" }),
    ...(vehicleClassId !== undefined && { vehicleClassId }),
    ...(hasTransponder !== undefined && vehicleClassId !== "motorcycle" && { vehicleTransponder: hasTransponder }),
    ...(hasTransponder !== undefined && vehicleClassId === "motorcycle" && params.get("mode") === "commute" &&
      { motorcycleAccount: hasTransponder }),
  };
}

export function withAvailableTimeSlots(draft: QuoteDraft, rateYear: RateYear): QuoteDraft {
  const available = getWeekdaySlots(rateYear);
  const resolveWeekday = (slot: QuoteDraft["weekdaySlot"]) => slot && available.includes(slot) ? slot : "";

  return {
    ...draft,
    weekdaySlot: resolveWeekday(draft.weekdaySlot),
    goWeekdaySlot: resolveWeekday(draft.goWeekdaySlot),
    returnWeekdaySlot: resolveWeekday(draft.returnWeekdaySlot),
  };
}

export function createQuoteDraft(search: string, rateYear: RateYear, preferences: QuotePreferences): QuoteDraft {
  const params = new URLSearchParams(search);
  const query = searchParamsToQuery(params);
  const currentSlot = resolveTimeSlot(new Date());
  const trip = query.day !== undefined || query.slot !== undefined ? getSavedTripSelection(query, rateYear) : undefined;
  const commute = getSavedCommuteSelection(query, rateYear);

  return {
    ...preferences,
    ...getLinkedPreferences(search),
    mode: params.get("mode") === "commute" ? "commute" : "single",
    dayType: trip?.dayType ?? currentSlot.dayType,
    weekdaySlot: trip?.dayType === "weekday"
      ? (trip.timeSlot?.dayType === "weekday" ? trip.timeSlot.slot : "")
      : (currentSlot.dayType === "weekday" ? currentSlot.slot : "7am"),
    weekendSlot: trip?.dayType === "weekend_or_holiday"
      ? (trip.timeSlot?.dayType === "weekend_or_holiday" ? trip.timeSlot.slot : "")
      : (currentSlot.dayType === "weekend_or_holiday" ? currentSlot.slot : "10am"),
    tripType: commute.tripType,
    commuteDays: commute.days,
    goWeekdaySlot: commute.departure,
    returnWeekdaySlot: commute.returnSlot,
    goWeekendSlot: commute.weekendDeparture,
    returnWeekendSlot: commute.weekendReturn,
  };
}
