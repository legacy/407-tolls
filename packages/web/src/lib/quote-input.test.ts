import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateToll, computeAllTimeSlotCosts, computeCommuteEstimate } from "@407-tolls/core";
import { GET as getTrip } from "@/app/api/toll/route";
import { GET as getCommute } from "@/app/api/commute/route";
import { buildCommuteInput, getSavedCommuteSelection, resolveCommuteInput } from "./build-commute-input";
import { buildTripInput, getSavedTripSelection, resolveTripInput } from "./build-trip-input";
import { buildCommuteEditUrl, buildCommuteShareUrl, buildQuoteRecoveryUrl, buildTripEditUrl, buildTripShareUrl } from "./params";
import { getSavedQuoteOptions, searchParamsToQuery } from "./quote-input";
import { findReplacementRamp } from "./ramp-recovery";
import { resolveInterchangeRoute } from "./load-toll-points";

const route = "jane-street-to-highway-404";
const origin = "http://localhost";
const cutoff = Date.parse("2027-01-01T05:00:00Z");
const tripLink = buildTripShareUrl({
  entryId: "25", exitId: "33", vehicleClassId: "light",
  hasTransponder: true, dayType: "weekday", slot: "6pm",
});
const commuteLink = buildCommuteShareUrl({
  entryId: "25", exitId: "33", vehicleClassId: "light", hasTransponder: false,
  tripType: "round_trip", commuteDays: [1, 3, 6],
  goSlot: "7am", returnSlot: "6pm", weekendGoSlot: "10am", weekendReturnSlot: "7pm",
});

afterEach(() => vi.useRealTimers());

describe("trip and commute input rules", () => {
  it.each([
    { time: cutoff - 1, year: 2026, totalCents: 1329, windows: 12 },
    { time: cutoff, year: 2027, totalCents: 1452, windows: 13 },
  ])("keeps the shared trip, calculator, and API in sync for $year", async ({ time, year, totalCents, windows }) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(time);
    const search = new URL(tripLink, origin).searchParams;
    const query = searchParamsToQuery(search);
    const shared = buildTripInput(route, query);
    const calculator = resolveTripInput("25", "33", query);
    expect(shared).toEqual(calculator);
    if (!shared?.ok) throw new Error("Expected a valid shared trip");

    const result = calculateToll({ ...shared.route, timeSlot: shared.timeSlot }, shared.rateYear);
    expect(result).toMatchObject({ rateYear: year, totalCents, timeSlot: { slot: "6pm" } });
    const byTimeSlot = computeAllTimeSlotCosts(shared.route, shared.rateYear);
    expect(byTimeSlot).toHaveLength(windows);
    const response = await getTrip(new Request(`${origin}/api/toll?entry=25&exit=33&${search}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ...result, byTimeSlot });
  });

  it("accepts the new weekday 12:30 slot only once the 2027 schedule applies", () => {
    expect(resolveTripInput("25", "33", { slot: "1230pm" }, 2026).ok).toBe(false);
    expect(resolveTripInput("25", "33", { slot: "1230pm" }, 2027)).toMatchObject({
      ok: true, timeSlot: { dayType: "weekday", slot: "1230pm" },
    });
    expect(resolveTripInput("25", "33", { slot: "1030am" }, 2027)).toMatchObject({
      ok: true, timeSlot: { dayType: "weekday", slot: "1030am" },
    });
  });

  it("uses defaults only for absent inputs and never treats time as a slot", () => {
    expect(buildTripInput(route, { time: "6pm", day: "weekend" })).toMatchObject({
      ok: true,
      route: { vehicleClassId: "light", hasTransponder: true },
      timeSlot: { dayType: "weekend_or_holiday", slot: "10am" },
    });
    expect(buildTripInput(route, { slot: "not-a-slot" })).toMatchObject({
      ok: false, error: expect.stringContaining("unavailable"),
    });
    expect(buildTripInput("25-to-33", {})).toBeNull();
  });

  it("rejects repeated or invalid explicit API selections with a client error", async () => {
    const prefix = `${origin}/api/toll?entry=25&exit=33`;
    for (const query of ["slot=6pm&slot=7am", "vehicleClass=unknown", "transponder=yes", "day=friday"]) {
      const response = await getTrip(new Request(`${prefix}&${query}`));
      expect(response.status, query).toBe(400);
    }
    expect((await getTrip(new Request(prefix))).status).toBe(200);
  });

  it("preserves weekend and return settings when sharing a commute", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(cutoff);
    const search = new URL(commuteLink, origin).searchParams;
    const shared = buildCommuteInput(route, searchParamsToQuery(search));
    if (!shared?.ok) throw new Error("Expected a valid shared commute");
    expect(shared.commuteInput).toMatchObject({
      route: { hasTransponder: false },
      commuteDays: [1, 3, 6],
      returnTimeSlot: { slot: "6pm" },
      weekendReturnTimeSlot: { slot: "7pm" },
    });

    const response = await getCommute(new Request(`${origin}/api/commute?entry=25&exit=33&${search}`));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      estimate: computeCommuteEstimate(shared.commuteInput, shared.rateYear),
    });
    const invalidDays = await getCommute(new Request(`${origin}/api/commute?entry=25&exit=33&days=1.5`));
    expect(invalidDays.status).toBe(400);
  });

  it("defaults motorcycle commutes to the account fee and honours an explicit account selection", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(cutoff);
    const prefix = `${origin}/api/commute?entry=25&exit=33&vehicleClass=motorcycle`;
    const standard = await getCommute(new Request(prefix));
    const linkedAccount = await getCommute(new Request(`${prefix}&transponder=true`));
    expect(await standard.json()).toMatchObject({ estimate: { perMonthCents: 73934 } });
    expect(await linkedAccount.json()).toMatchObject({ estimate: { perMonthCents: 73424 } });
  });

  it("opens a shared weekend trip in the calculator using the same vehicle, time and prices", () => {
    const editUrl = buildTripEditUrl({
      entryId: "25", exitId: "33", vehicleClassId: "medium",
      dayType: "weekend_or_holiday", slot: "10am", hasTransponder: false,
    });
    const query = searchParamsToQuery(new URL(editUrl, origin).searchParams);
    expect(query.mode).toBe("trip");
    expect(getSavedQuoteOptions(query)).toEqual({ vehicleClassId: "medium", hasTransponder: false });
    expect(getSavedTripSelection(query, 2026)).toEqual({
      dayType: "weekend_or_holiday",
      timeSlot: { dayType: "weekend_or_holiday", slot: "10am" },
    });
    const input = resolveTripInput("25", "33", query, 2026);
    if (!input.ok) throw new Error(input.error);
    expect(calculateToll({ ...input.route, timeSlot: input.timeSlot }, 2026).totalCents).toBe(2605);
  });

  it("opens a shared one-way Saturday commute without applying the weekday defaults", () => {
    const editUrl = buildCommuteEditUrl({
      entryId: "25", exitId: "33", vehicleClassId: "medium", hasTransponder: false,
      tripType: "one_way", commuteDays: [6], goSlot: "7am", weekendGoSlot: "9pm",
    });
    const query = searchParamsToQuery(new URL(editUrl, origin).searchParams);
    expect(query.mode).toBe("commute");
    expect(getSavedCommuteSelection(query, 2026)).toMatchObject({
      tripType: "one_way", days: [6], weekendDeparture: "9pm",
    });
    const input = resolveCommuteInput("25", "33", query, 2026);
    if (!input.ok) throw new Error(input.error);
    expect(computeCommuteEstimate(input.commuteInput, 2026).perMonthCents).toBe(8187);
  });

  it("leaves an unavailable saved time blank while retaining other editable fields", () => {
    const url = buildQuoteRecoveryUrl("25", "33", "commute", {
      tripType: "round_trip", days: "1,6", departure: "1230pm", return: "6pm",
      weekendDeparture: "9pm", vehicleClass: "heavy_single", transponder: "false",
    });
    const query = searchParamsToQuery(new URL(url, origin).searchParams);
    expect(getSavedQuoteOptions(query)).toEqual({ vehicleClassId: "heavy_single", hasTransponder: false });
    expect(getSavedCommuteSelection(query, 2026)).toMatchObject({
      tripType: "round_trip", days: [1, 6], departure: "", returnSlot: "6pm", weekendDeparture: "9pm",
    });
    expect(getSavedTripSelection({ day: "weekday", slot: "1230pm" }, 2026)).toEqual({
      dayType: "weekday", timeSlot: undefined,
    });

    const recovered = resolveTripInput("25", "33", { vehicleClass: "medium", transponder: "false", slot: "6pm" }, 2026);
    if (!recovered.ok) throw new Error(recovered.error);
    const sharedUrl = buildTripShareUrl({
      entryId: recovered.entryId,
      exitId: recovered.exitId,
      vehicleClassId: recovered.route.vehicleClassId,
      hasTransponder: recovered.route.hasTransponder,
      dayType: recovered.timeSlot.dayType,
      slot: recovered.timeSlot.slot,
    });
    const reopened = buildTripInput(route, searchParamsToQuery(new URL(sharedUrl, origin).searchParams), 2026);
    expect(reopened).toEqual(recovered);
    expect(calculateToll({ ...recovered.route, timeSlot: recovered.timeSlot }, 2026).totalCents).toBe(2474);
  });

  it.each([
    { slug: "bramalea-road-to-dixie-road", entry: "16", exit: "15", field: "entry", direction: "westbound", corrected: ["17", "15"] },
    { slug: "dixie-road-to-bramalea-road", entry: "15", exit: "16", field: "exit", direction: "eastbound", corrected: ["15", "17"] },
  ] as const)("finds a usable $direction $field for $slug", ({ slug, entry, exit, field, direction, corrected }) => {
    const trip = buildTripInput(slug, {}, 2026);
    const commute = buildCommuteInput(slug, {}, 2026);
    expect(trip).toMatchObject({ ok: false, ramp: { field, direction }, error: expect.stringContaining("Bramalea Road") });
    expect(commute).toMatchObject({ ok: false, ramp: { field, direction } });
    if (!trip || trip.ok || !trip.ramp) throw new Error("Expected a ramp problem");

    expect(findReplacementRamp(entry, exit, trip.ramp)?.id).toBe("17");
    expect(resolveInterchangeRoute(corrected[0], corrected[1])).toMatchObject({ ok: true, direction });
  });

  it("uses the shared trip's defaults when recovering a bare quote link", () => {
    const query = searchParamsToQuery(new URL(buildQuoteRecoveryUrl("17", "15", "trip", {}), origin).searchParams);
    expect(query).toMatchObject({ entry: "17", exit: "15", day: "weekday", vehicleClass: "light", transponder: "true" });
    expect(getSavedTripSelection(query, 2026).timeSlot).toEqual({ dayType: "weekday", slot: "7am" });
  });
});
