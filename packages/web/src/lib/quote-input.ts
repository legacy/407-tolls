import { z } from "zod";
import { VehicleClassIdSchema, type VehicleClassId } from "@407-tolls/core";
import type { Query } from "./types";
import { buildRouteInput } from "./load-toll-points";
import { quoteInputFailure } from "./quote-input-failure";

const routeOptions = z.object({
  vehicleClass: VehicleClassIdSchema.optional(),
  transponder: z.enum(["true", "false"]).optional(),
});

export function defaultQuoteTransponder(vehicleClassId: VehicleClassId | undefined): boolean {
  return vehicleClassId !== "motorcycle";
}

export function getSavedQuoteOptions(query: Query) {
  const vehicle = routeOptions.shape.vehicleClass.safeParse(query.vehicleClass);
  const transponder = routeOptions.shape.transponder.safeParse(query.transponder);
  return {
    vehicleClassId: vehicle.data,
    hasTransponder: transponder.data === undefined ? undefined : transponder.data === "true",
  };
}

export function resolveQuoteRoute(entryId: string, exitId: string, query: Query) {
  const options = routeOptions.safeParse(query);
  if (!options.success) {
    return quoteInputFailure("Choose a valid vehicle class and transponder option.");
  }
  const vehicleClassId = options.data.vehicleClass ?? "light";
  const hasTransponder = options.data.transponder === undefined
    ? defaultQuoteTransponder(vehicleClassId)
    : options.data.transponder === "true";
  return buildRouteInput({
    entryId,
    exitId,
    vehicleClassId,
    hasTransponder,
  });
}

export function searchParamsToQuery(searchParams: URLSearchParams): Query {
  const query: Query = Object.create(null);
  for (const [key, value] of searchParams) {
    const existing = query[key];
    query[key] = existing === undefined
      ? value
      : typeof existing === "string" ? [existing, value] : [...existing, value];
  }
  return query;
}
