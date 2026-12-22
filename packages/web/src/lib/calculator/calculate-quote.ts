import {
  calculateToll,
  computeAllTimeSlotCosts,
  computeCommuteEstimate,
  computeCommuteRateComparison,
  computeNearbyComparison,
  computeTripRateComparison,
  type Interchange,
  type RateYear,
  type UpcomingRateChange,
} from "@407-tolls/core";
import { resolveCommuteInput } from "../build-commute-input";
import { resolveTripInput } from "../build-trip-input";
import { getDraftTransponder, type QuoteDraft } from "../quote-draft/draft";

function calculateTripQuote(draft: QuoteDraft, rateYear: RateYear, upcomingRateChange?: UpcomingRateChange) {
  const { entryId, exitId, dayType, weekdaySlot, weekendSlot, vehicleClassId } = draft;
  const weekday = dayType === "weekday";
  const input = resolveTripInput(entryId, exitId, {
    vehicleClass: vehicleClassId,
    transponder: String(getDraftTransponder(draft)),
    day: weekday ? "weekday" : "weekend",
    slot: weekday ? weekdaySlot : weekendSlot,
  }, rateYear);
  if (!input.ok) return { kind: "invalid", message: input.error, ramp: input.ramp } as const;

  const tollInput = { ...input.route, timeSlot: input.timeSlot };
  const result = calculateToll(tollInput, input.rateYear);
  return {
    kind: "trip",
    selection: { entryId: input.entryId, exitId: input.exitId },
    result: { ...result, byTimeSlot: computeAllTimeSlotCosts(input.route, input.rateYear) },
    rateComparison: computeTripRateComparison(tollInput, result, upcomingRateChange),
    vehicleClassId: input.route.vehicleClassId,
    hasTransponder: input.route.hasTransponder,
  } as const;
}

function calculateCommuteQuote(
  draft: QuoteDraft,
  rateYear: RateYear,
  interchanges: Interchange[],
  upcomingRateChange?: UpcomingRateChange,
) {
  const input = resolveCommuteInput(draft.entryId, draft.exitId, {
    vehicleClass: draft.vehicleClassId,
    transponder: String(getDraftTransponder(draft)),
    tripType: draft.tripType,
    days: draft.commuteDays.join(","),
    departure: draft.goWeekdaySlot,
    return: draft.returnWeekdaySlot,
    weekendDeparture: draft.goWeekendSlot,
    weekendReturn: draft.returnWeekendSlot,
  }, rateYear);
  if (!input.ok) return { kind: "invalid", message: input.error, ramp: input.ramp } as const;

  const { route, schedule } = input;
  const estimate = computeCommuteEstimate(input.commuteInput, input.rateYear);
  return {
    kind: "commute",
    selection: { entryId: input.entryId, exitId: input.exitId },
    estimate,
    rateComparison: computeCommuteRateComparison(input.commuteInput, estimate, upcomingRateChange),
    nearby: computeNearbyComparison({
      entryInterchange: input.entry,
      exitInterchange: input.exit,
      interchanges,
      route,
      estimate,
      schedule,
    }),
    entryName: input.entry.name,
    exitName: input.exit.name,
    vehicleClassId: route.vehicleClassId,
    hasTransponder: route.hasTransponder,
    tripType: schedule.tripType,
    commuteDays: schedule.commuteDays,
    shareParams: {
      goSlot: schedule.goTimeSlot.slot,
      weekendGoSlot: schedule.weekendGoTimeSlot.slot,
      ...(schedule.tripType === "round_trip" && {
        returnSlot: schedule.returnTimeSlot.slot,
        weekendReturnSlot: schedule.weekendReturnTimeSlot.slot,
      }),
    },
  } as const;
}

export function calculateQuote(
  draft: QuoteDraft,
  rateYear: RateYear,
  interchanges: Interchange[],
  upcomingRateChange?: UpcomingRateChange,
) {
  if (!draft.entryId || !draft.exitId) return null;
  try {
    return draft.mode === "commute"
      ? calculateCommuteQuote(draft, rateYear, interchanges, upcomingRateChange)
      : calculateTripQuote(draft, rateYear, upcomingRateChange);
  } catch (err) {
    return { kind: "error", message: err instanceof Error ? err.message : "Something went wrong" } as const;
  }
}
