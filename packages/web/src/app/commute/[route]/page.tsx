import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  computeCommuteEstimate, computeCommuteRateComparison, computeNearbyComparison, getRateYear, getVehicleClass,
} from "@407-tolls/core";
import { getVisibleRateChange } from "@/lib/upcoming-rate-change";
import { buildQuoteRecoveryUrl } from "@/lib/params";
import type { CommuteInput } from "@407-tolls/core";
import { interchanges } from "@/data";
import type { Query } from "@/lib/types";
import { buildCommuteInput } from "@/lib/build-commute-input";
import { formatDollars, formatCommuteDays } from "@/lib/format";
import { buildCommuteOgImageUrl, OG_SIZE } from "@/lib/og";
import { QuoteInputError } from "@/components/results/quote-input-error";
import { SharedCommuteTiming } from "@/components/results/shared-quote-timing";
import { CommutePageClient } from "./commute-page-client";

// Next.js statically analyzes this value, so it must be a literal.
export const revalidate = 86400;

interface PageProps {
  params: Promise<{ route: string }>;
  searchParams: Promise<Query>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { route } = await params;
  const query = await searchParams;
  const resolved = buildCommuteInput(route, query);
  if (!resolved || !resolved.ok) {
    return { title: "Commute estimate unavailable", robots: { index: false, follow: true } };
  }

  const estimate = computeCommuteEstimate(resolved.commuteInput, resolved.rateYear);
  const vehicleClass = getVehicleClass({ id: resolved.route.vehicleClassId, rateYear: resolved.rateYear });

  const dayLabels = formatCommuteDays(resolved.schedule.commuteDays);
  const title = `${resolved.entry.name} to ${resolved.exit.name} commute (${vehicleClass.name}): ${formatDollars(
    estimate.perMonthCents,
  )}/mo`;
  const description = `407 ETR commute estimate: ${formatDollars(
    estimate.perMonthCents,
  )}/month for ${resolved.entry.name} to ${resolved.exit.name}. ${vehicleClass.name}, ${dayLabels}.`;

  const ogImageUrl = buildCommuteOgImageUrl(route, query, resolved.rateYear);

  return {
    title,
    description,
    alternates: { canonical: `/commute/${route}` },
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: ogImageUrl, ...OG_SIZE, alt: title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function CommutePage({ params, searchParams }: PageProps) {
  const [{ route }, query] = await Promise.all([params, searchParams]);
  const now = Date.now();
  const resolved = buildCommuteInput(route, query, getRateYear(now));
  if (!resolved) notFound();
  if (!resolved.ok) {
    return (
      <QuoteInputError
        message={resolved.error}
        href={buildQuoteRecoveryUrl(resolved.entryId, resolved.exitId, "commute", query)}
      />
    );
  }

  const base = resolved.commuteInput;
  const inputWith: CommuteInput = {
    ...base,
    route: { ...base.route, hasTransponder: true },
  };
  const inputWithout: CommuteInput = {
    ...base,
    route: { ...base.route, hasTransponder: false },
  };

  const estimate = computeCommuteEstimate(inputWith, resolved.rateYear);
  const estimateWithout = computeCommuteEstimate(inputWithout, resolved.rateYear);
  const upcoming = getVisibleRateChange(now);

  const nearby = computeNearbyComparison({
    entryInterchange: resolved.entry,
    exitInterchange: resolved.exit,
    interchanges,
    route: inputWith.route,
    estimate,
    schedule: resolved.schedule,
  });

  const shareParams =
    inputWith.tripType === "round_trip"
      ? {
          goSlot: inputWith.goTimeSlot.slot,
          returnSlot: inputWith.returnTimeSlot.slot,
          weekendGoSlot: inputWith.weekendGoTimeSlot.slot,
          weekendReturnSlot: inputWith.weekendReturnTimeSlot.slot,
        }
      : {
          goSlot: inputWith.goTimeSlot.slot,
          weekendGoSlot: inputWith.weekendGoTimeSlot.slot,
        };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <CommutePageClient
        estimate={estimate}
        estimateWithout={estimateWithout}
        rateComparison={computeCommuteRateComparison(inputWith, estimate, upcoming)}
        rateComparisonWithout={computeCommuteRateComparison(inputWithout, estimateWithout, upcoming)}
        timing={<SharedCommuteTiming schedule={resolved.schedule} estimate={estimate} />}
        entryName={resolved.entry.name}
        exitName={resolved.exit.name}
        vehicleClassId={inputWith.route.vehicleClassId}
        tripType={resolved.schedule.tripType}
        commuteDays={resolved.schedule.commuteDays}
        hasTransponder={resolved.route.hasTransponder}
        shareParams={shareParams}
        entryId={resolved.entryId}
        exitId={resolved.exitId}
        nearby={nearby}
      />
    </main>
  );
}
