import { z } from "zod";
import { VehicleClassIdSchema } from "@407-tolls/core";
import type { Query } from "./types";
import { buildRouteInput } from "./load-toll-points";

const routeOptions = z.object({
  vehicleClass: VehicleClassIdSchema.optional(),
  transponder: z.enum(["true", "false"]).optional(),
});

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
    return { ok: false, error: "Choose a valid vehicle class and transponder option." } as const;
  }
  const vehicleClassId = options.data.vehicleClass ?? "light";
  const hasTransponder = options.data.transponder === undefined
    ? vehicleClassId !== "motorcycle"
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
