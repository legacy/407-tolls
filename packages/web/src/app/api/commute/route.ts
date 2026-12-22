import { NextResponse } from "next/server";
import { computeCommuteEstimate, computeNearbyComparison } from "@407-tolls/core";
import { interchanges } from "@/data";
import { resolveCommuteInput } from "@/lib/build-commute-input";
import { getRateCacheHeaders } from "@/lib/cache";
import { searchParamsToQuery } from "@/lib/quote-input";

export async function GET(req: Request) {
  try {
    const query = searchParamsToQuery(new URL(req.url).searchParams);
    if (typeof query.entry !== "string" || typeof query.exit !== "string" || !query.entry || !query.exit) {
      return NextResponse.json({ error: "Provide one entry and one exit." }, { status: 400 });
    }

    const commute = resolveCommuteInput(query.entry, query.exit, query);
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
    return NextResponse.json({ estimate, nearby }, { headers: getRateCacheHeaders(commute.rateYear) });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
