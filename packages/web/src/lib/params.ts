import type { RateYear } from "@407-tolls/core";
import type { TollQueryParams, CommuteQueryParams, Query } from "./types";
import { buildSlugRoute } from "./slugs";
import { defaultQuoteTransponder, getSavedQuoteOptions } from "./quote-input";

function buildTollSearchParams(params: TollQueryParams): URLSearchParams {
  return new URLSearchParams({
    vehicleClass: params.vehicleClassId,
    day: params.dayType === "weekday" ? "weekday" : "weekend",
    slot: params.slot,
    transponder: String(params.hasTransponder),
  });
}

function buildCommuteSearchParams(params: CommuteQueryParams): URLSearchParams {
  const result = new URLSearchParams({
    vehicleClass: params.vehicleClassId,
    tripType: params.tripType,
    days: params.commuteDays.join(","),
    departure: params.goSlot,
    weekendDeparture: params.weekendGoSlot,
    transponder: String(params.hasTransponder),
  });
  if (params.returnSlot) result.set("return", params.returnSlot);
  if (params.weekendReturnSlot) result.set("weekendReturn", params.weekendReturnSlot);
  return result;
}

export function buildTollApiUrl(params: TollQueryParams, rateYear: RateYear): string {
  const query = buildTollSearchParams(params);
  query.set("entry", params.entryId);
  query.set("exit", params.exitId);
  query.set("rateYear", String(rateYear));
  return `/api/toll?${query}`;
}

export function buildCommuteApiUrl(params: CommuteQueryParams, rateYear: RateYear): string {
  const query = buildCommuteSearchParams(params);
  query.set("entry", params.entryId);
  query.set("exit", params.exitId);
  query.set("rateYear", String(rateYear));
  return `/api/commute?${query}`;
}

export function buildTripShareUrl(params: TollQueryParams): string {
  return `/trip/${buildSlugRoute(params.entryId, params.exitId)}?${buildTollSearchParams(params)}`;
}

export function buildCommuteShareUrl(params: CommuteQueryParams): string {
  return `/commute/${buildSlugRoute(params.entryId, params.exitId)}?${buildCommuteSearchParams(params)}`;
}

function buildCalculatorUrl(entryId: string, exitId: string, mode: "trip" | "commute", settings: URLSearchParams) {
  return `/?${new URLSearchParams({ entry: entryId, exit: exitId, mode })}&${settings}`;
}

export function buildTripEditUrl(params: TollQueryParams): string {
  return buildCalculatorUrl(params.entryId, params.exitId, "trip", buildTollSearchParams(params));
}

export function buildCommuteEditUrl(params: CommuteQueryParams): string {
  return buildCalculatorUrl(params.entryId, params.exitId, "commute", buildCommuteSearchParams(params));
}

export function buildQuoteRecoveryUrl(entryId: string, exitId: string, mode: "trip" | "commute", query: Query) {
  const settings = new URLSearchParams();
  const modeFields = mode === "trip"
    ? ["day", "slot"]
    : ["tripType", "days", "departure", "return", "weekendDeparture", "weekendReturn"];
  for (const field of ["vehicleClass", "transponder", ...modeFields]) {
    const value = query[field];
    if (typeof value === "string") settings.set(field, value);
    else if (value) for (const item of value) settings.append(field, item);
  }
  // Carry the shared quote defaults through to the calculator, which also has saved preferences.
  const { vehicleClassId } = getSavedQuoteOptions(query);
  if (!settings.has("vehicleClass")) settings.set("vehicleClass", vehicleClassId ?? "light");
  if (!settings.has("transponder")) settings.set("transponder", String(defaultQuoteTransponder(vehicleClassId)));
  if (mode === "trip" && !settings.has("day")) settings.set("day", "weekday");
  return buildCalculatorUrl(entryId, exitId, mode, settings);
}
