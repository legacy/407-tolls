import { searchParamsToQuery } from "@/lib/quote-input";
import { rateResponseCacheHeaders } from "@/lib/cache";
import { quoteRateYearQuery } from "@/lib/quote-api/rate-year";
import { ImageResponse } from "next/og";
import { calculateToll, getVehicleClass } from "@407-tolls/core";
import { buildTripInput } from "@/lib/build-trip-input";
import { formatDollars, formatTimeSlot } from "@/lib/format";
import { OG_SIZE, OG_MAX_NAME_LENGTH, OgDefault, OgCard, OgBadge, truncate } from "@/lib/og";
import { loadOgFonts } from "@/lib/og-fonts";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParamsToQuery(searchParams);
  const rateYear = quoteRateYearQuery.safeParse(query.rateYear);
  if (!rateYear.success) {
    return Response.json({ error: "Choose a published rate year." }, { status: 400 });
  }

  const routeParam = searchParams.get("route");
  if (!routeParam) return OgDefault(rateResponseCacheHeaders);

  const trip = buildTripInput(routeParam, query, rateYear.data);
  if (!trip || !trip.ok) return OgDefault(rateResponseCacheHeaders);

  const result = calculateToll({
    ...trip.route,
    timeSlot: trip.timeSlot,
  }, trip.rateYear);

  const vehicleClass = getVehicleClass({ id: trip.route.vehicleClassId, rateYear: trip.rateYear });
  const totalKm = result.perZone.reduce((sum, z) => sum + z.distanceKm, 0);
  const zoneCount = result.perZone.length;
  const fonts = await loadOgFonts();

  const price = formatDollars(result.totalCents);

  const withTransponder = calculateToll({
    ...trip.route,
    timeSlot: trip.timeSlot,
    hasTransponder: true,
  }, trip.rateYear);
  const withoutTransponder = calculateToll({
    ...trip.route,
    timeSlot: trip.timeSlot,
    hasTransponder: false,
  }, trip.rateYear);
  const diffCents = withoutTransponder.totalCents - withTransponder.totalCents;
  const savings = diffCents > 0
    ? trip.route.hasTransponder
      ? { variant: "positive" as const, text: `${formatDollars(diffCents)} camera charge avoided` }
      : { variant: "negative" as const, text: `Includes ${formatDollars(diffCents)} camera charge` }
    : null;

  return new ImageResponse(
    <OgCard
      rateYear={trip.rateYear}
      label="Toll Estimate"
      entryName={truncate(trip.entry.name, OG_MAX_NAME_LENGTH)}
      exitName={truncate(trip.exit.name, OG_MAX_NAME_LENGTH)}
      priceContent={
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <span
            style={{
              fontSize: 136,
              fontWeight: 700,
              color: "#ffffff",
              lineHeight: 1,
              letterSpacing: -3,
            }}
          >
            {price}
          </span>
          {savings && <OgBadge variant={savings.variant} text={savings.text} />}
        </div>
      }
      pills={[`${totalKm.toFixed(1)} km`, `${zoneCount} zones`, vehicleClass.name, formatTimeSlot(trip.timeSlot.slot)]}
      ctaText="Calculate your toll →"
    />,
    { ...OG_SIZE, fonts, headers: rateResponseCacheHeaders },
  );
}
