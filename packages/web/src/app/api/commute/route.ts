import { NextResponse } from "next/server";
import { computeCommuteEstimate, computeNearbyComparison } from "@407-tolls/core";
import { interchanges } from "@/data";
import { resolveCommuteInput } from "@/lib/build-commute-input";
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

    const commute = resolveCommuteInput(query.entry, query.exit, query, requestedYear.data);
    if (!commute.ok) return NextResponse.json({ error: commute.error }, { status: 400 });

    const estimate = computeCommuteEstimate(commute.commuteInput, commute.rateYear);
    const nearby = computeNearbyComparison({
      entryInterchange: commute.entry,
      exitInterchange: commute.exit,
      interchanges,
      route: commute.route,
      estimate,
      schedule: commute.schedule,
    });
    const headers = requestedYear.data === undefined ? getRateCacheHeaders(commute.rateYear) : pinnedRateCacheHeaders;
    return NextResponse.json({ estimate, nearby }, { headers });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
