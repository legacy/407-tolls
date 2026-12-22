import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  calculateToll, computeAllTimeSlotCosts, computeTripRateComparison, getRateYear, getVehicleClass,
} from "@407-tolls/core";
import type { Query } from "@/lib/types";
import { buildTripInput } from "@/lib/build-trip-input";
import { formatDollars } from "@/lib/format";
import { buildTripOgImageUrl, OG_SIZE } from "@/lib/og";
import { getVisibleRateChange } from "@/lib/upcoming-rate-change";
import { QuoteInputError } from "@/components/results/quote-input-error";
import { SharedTripTiming } from "@/components/results/shared-quote-timing";
import { TripPageClient } from "./trip-page-client";

// Next.js statically analyzes this value, so it must be a literal.
export const revalidate = 86400;

interface PageProps {
  params: Promise<{ route: string }>;
  searchParams: Promise<Query>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const routeParam = (await params).route;
  const query = await searchParams;
  const trip = buildTripInput(routeParam, query);
  if (!trip || !trip.ok) {
    return { title: "Trip estimate unavailable", robots: { index: false, follow: true } };
  }

  const result = calculateToll({
    ...trip.route,
    timeSlot: trip.timeSlot,
  }, trip.rateYear);
  const vehicleClass = getVehicleClass({ id: trip.route.vehicleClassId, rateYear: trip.rateYear });
  const km = result.perZone.reduce((s, z) => s + z.distanceKm, 0).toFixed(1);
  const title = `${trip.entry.name} to ${trip.exit.name} (${vehicleClass.name}) - ${formatDollars(
    result.totalCents,
  )}`;
  const description = `407 ETR toll estimate: ${formatDollars(result.totalCents)} for ${
    trip.entry.name
  } to ${trip.exit.name}. ${vehicleClass.name}, ${km} km across ${result.perZone.length} zones.`;
  const ogImageUrl = buildTripOgImageUrl(routeParam, query, trip.rateYear);

  return {
    title,
    description,
    alternates: { canonical: `/trip/${routeParam}` },
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: ogImageUrl, ...OG_SIZE, alt: title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function TripPage({ params, searchParams }: PageProps) {
  const [{ route: routeParam }, query] = await Promise.all([params, searchParams]);
  const now = Date.now();
  const trip = buildTripInput(routeParam, query, getRateYear(now));
  if (!trip) notFound();
  if (!trip.ok) {
    return (
      <QuoteInputError
        message={trip.error}
        entryId={trip.entryId}
        exitId={trip.exitId}
        mode="trip"
        query={query}
        ramp={trip.ramp}
      />
    );
  }

  const routeWith = { ...trip.route, hasTransponder: true };
  const routeWithout = { ...trip.route, hasTransponder: false };

  const inputWith = { ...routeWith, timeSlot: trip.timeSlot };
  const inputWithout = { ...routeWithout, timeSlot: trip.timeSlot };
  const resultWith = calculateToll(inputWith, trip.rateYear);
  const resultWithout = calculateToll(inputWithout, trip.rateYear);
  const byTimeSlotWith = computeAllTimeSlotCosts(routeWith, trip.rateYear);
  const byTimeSlotWithout = computeAllTimeSlotCosts(routeWithout, trip.rateYear);
  const upcoming = getVisibleRateChange(now);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <TripPageClient
        breakdown={{ ...resultWith, byTimeSlot: byTimeSlotWith }}
        breakdownWithout={{ ...resultWithout, byTimeSlot: byTimeSlotWithout }}
        rateComparison={computeTripRateComparison(inputWith, resultWith, upcoming)}
        rateComparisonWithout={computeTripRateComparison(inputWithout, resultWithout, upcoming)}
        timing={<SharedTripTiming timeSlot={resultWith.timeSlot} rateYear={resultWith.rateYear} />}
        entryName={trip.entry.name}
        exitName={trip.exit.name}
        entryId={trip.entryId}
        exitId={trip.exitId}
        vehicleClassId={trip.route.vehicleClassId}
        hasTransponder={trip.route.hasTransponder}
      />
    </main>
  );
}
