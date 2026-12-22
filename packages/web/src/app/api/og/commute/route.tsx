import { searchParamsToQuery } from "@/lib/quote-input";
import { rateResponseCacheHeaders } from "@/lib/cache";
import { quoteRateYearQuery } from "@/lib/quote-api/rate-year";
import { ImageResponse } from "next/og";
import { computeCommuteEstimate } from "@407-tolls/core";
import { buildCommuteInput } from "@/lib/build-commute-input";
import { formatDollars, formatCommuteDays, formatTimeSlot } from "@/lib/format";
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

  const resolved = buildCommuteInput(routeParam, query, rateYear.data);
  if (!resolved || !resolved.ok) return OgDefault(rateResponseCacheHeaders);

  const estimate = computeCommuteEstimate(resolved.commuteInput, resolved.rateYear);

  const diffCents = estimate.transponderSavingsMonthCents;
  const savings = diffCents > 0
    ? resolved.route.hasTransponder
      ? { variant: "positive" as const, text: `${formatDollars(diffCents)}/mo in fees avoided` }
      : { variant: "negative" as const, text: `Includes ${formatDollars(diffCents)}/mo in fees` }
    : null;

  const monthly = formatDollars(estimate.perMonthCents);
  const yearly = formatDollars(estimate.perYearCents);
  const dayLabel = formatCommuteDays(resolved.schedule.commuteDays);
  const tripLabel = resolved.schedule.tripType === "round_trip" ? "Round trip" : "One way";
  const departTime = formatTimeSlot(resolved.commuteInput.goTimeSlot.slot);
  const returnTime = resolved.commuteInput.tripType === "round_trip"
    ? formatTimeSlot(resolved.commuteInput.returnTimeSlot.slot)
    : null;
  const fonts = await loadOgFonts();

  return new ImageResponse(
    <OgCard
      rateYear={resolved.rateYear}
      label="Commute Cost"
      entryName={truncate(resolved.entry.name, OG_MAX_NAME_LENGTH)}
      exitName={truncate(resolved.exit.name, OG_MAX_NAME_LENGTH)}
      roundTrip={resolved.schedule.tripType === "round_trip"}
      priceContent={
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span
                style={{
                  fontSize: 112,
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1,
                  letterSpacing: -3,
                }}
              >
                {monthly}
              </span>
              <span style={{ fontSize: 36, fontWeight: 600, color: "#3b82f6", marginLeft: 6 }}>
                /mo
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span
                style={{
                  fontSize: 44,
                  fontWeight: 700,
                  color: "rgba(255,255,255,0.3)",
                  lineHeight: 1,
                  letterSpacing: -1,
                }}
              >
                {yearly}
              </span>
              <span style={{ fontSize: 20, fontWeight: 600, color: "rgba(255,255,255,0.2)", marginLeft: 4 }}>
                /yr
              </span>
            </div>
          </div>
          {savings && <OgBadge variant={savings.variant} text={savings.text} />}
        </div>
      }
      pills={[
        dayLabel,
        tripLabel,
        ...(returnTime
          ? [`Depart ${departTime}`, `Return ${returnTime}`]
          : [departTime]),
      ]}
      ctaText="Calculate your commute →"
    />,
    { ...OG_SIZE, fonts, headers: rateResponseCacheHeaders },
  );
}
