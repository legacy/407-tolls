import { NextResponse } from "next/server";
import { calculateToll, computeAllTimeSlotCosts } from "@407-tolls/core";
import { resolveTripInput } from "@/lib/build-trip-input";
import { getRateCacheHeaders, pinnedRateCacheHeaders } from "@/lib/cache";
import { quoteRateYearQuery } from "@/lib/quote-api/rate-year";
import { searchParamsToQuery } from "@/lib/quote-input";

export async function GET(req: Request) {
  try {
    const query = searchParamsToQuery(new URL(req.url).searchParams);
    if (typeof query.entry !== "string" || typeof query.exit !== "string" || !query.entry || !query.exit) {
      return NextResponse.json({ error: "Provide one entry and one exit." }, { status: 400 });
    }

    const requestedYear = quoteRateYearQuery.safeParse(query.rateYear);
    if (!requestedYear.success) {
      return NextResponse.json({ error: "Choose a published rate year." }, { status: 400 });
    }

    const trip = resolveTripInput(query.entry, query.exit, query, requestedYear.data);
    if (!trip.ok) return NextResponse.json({ error: trip.error }, { status: 400 });

    const result = calculateToll({ ...trip.route, timeSlot: trip.timeSlot }, trip.rateYear);
    const byTimeSlot = computeAllTimeSlotCosts(trip.route, trip.rateYear);
    const headers = requestedYear.data === undefined ? getRateCacheHeaders(trip.rateYear) : pinnedRateCacheHeaders;
    return NextResponse.json({ ...result, byTimeSlot }, { headers });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
