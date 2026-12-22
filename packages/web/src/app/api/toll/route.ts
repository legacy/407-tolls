import { NextResponse } from "next/server";
import { calculateToll, computeAllTimeSlotCosts } from "@407-tolls/core";
import { resolveTripInput } from "@/lib/build-trip-input";
import { getRateCacheHeaders } from "@/lib/cache";
import { searchParamsToQuery } from "@/lib/quote-input";

export async function GET(req: Request) {
  try {
    const query = searchParamsToQuery(new URL(req.url).searchParams);
    if (typeof query.entry !== "string" || typeof query.exit !== "string" || !query.entry || !query.exit) {
      return NextResponse.json({ error: "Provide one entry and one exit." }, { status: 400 });
    }

    const trip = resolveTripInput(query.entry, query.exit, query);
    if (!trip.ok) return NextResponse.json({ error: trip.error }, { status: 400 });

    const result = calculateToll({ ...trip.route, timeSlot: trip.timeSlot }, trip.rateYear);
    const byTimeSlot = computeAllTimeSlotCosts(trip.route, trip.rateYear);
    return NextResponse.json({ ...result, byTimeSlot }, { headers: getRateCacheHeaders(trip.rateYear) });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
