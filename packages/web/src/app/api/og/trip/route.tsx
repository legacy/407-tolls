import { searchParamsToQuery } from "@/lib/quote-input";
import { getRateCacheHeaders } from "@/lib/cache";
import { ImageResponse } from "next/og";
import { calculateToll, getVehicleClass } from "@407-tolls/core";
import { buildTripInput } from "@/lib/build-trip-input";
import { formatDollars, formatTimeSlot } from "@/lib/format";
import { OG_SIZE, OG_MAX_NAME_LENGTH, loadFonts, OgDefault, OgCard, OgBadge, truncate } from "@/lib/og";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const routeParam = searchParams.get("route");
  if (!routeParam) return OgDefault();

  const trip = buildTripInput(routeParam, searchParamsToQuery(searchParams));
  if (!trip || !trip.ok) return OgDefault();

  const result = calculateToll({
    ...trip.route,
    timeSlot: trip.timeSlot,
  }, trip.rateYear);

  const vehicleClass = getVehicleClass({ id: trip.route.vehicleClassId, rateYear: trip.rateYear });
  const totalKm = result.perZone.reduce((sum, z) => sum + z.distanceKm, 0);
  const zoneCount = result.perZone.length;
  const fonts = await loadFonts();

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
    { ...OG_SIZE, fonts, headers: getRateCacheHeaders(trip.rateYear) },
  );
}
