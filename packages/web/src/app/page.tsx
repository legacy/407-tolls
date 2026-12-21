import { Suspense } from "react";
import { getRateNotice, getRateYear, TOLL_TIME_ZONE } from "@407-tolls/core";
import type { Metadata } from "next";
import { gantries, interchanges, highwayGeometry } from "@/data";
import { ClientApp } from "@/components/client-app";
import { BASE_URL } from "@/lib/constants";
import { isFeatureEnabled } from "@/lib/feature-flags";

export const metadata: Metadata = {
  alternates: { canonical: BASE_URL },
};

export default function Home() {
  const now = Date.now();
  const notice = isFeatureEnabled("upcomingRateNotice") ? getRateNotice(now) : undefined;
  const upcomingSchedule = notice?.visible ? notice.schedule : undefined;
  const effectiveDate = upcomingSchedule && new Intl.DateTimeFormat("en-CA", {
    dateStyle: "long",
    timeZone: TOLL_TIME_ZONE,
  }).format(upcomingSchedule.effectiveAt);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "407 ETR Toll Calculator",
    url: BASE_URL,
    description:
      "Calculate 407 ETR toll costs for any route. Compare transponder savings, estimate commute costs, and find the cheapest on-ramps.",
    applicationCategory: "UtilityApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "CAD" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {upcomingSchedule && (
          <section
            aria-labelledby="rate-update-heading"
            className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <h2 id="rate-update-heading" className="font-semibold">
              407 ETR rates and fees change {effectiveDate}
            </h2>
            <p className="mt-1">
              Calculator estimates use the {getRateYear(now)} schedule. For travel on or after {effectiveDate}, see{" "}
              <a
                href="https://www.407etr.com/en/rates"
                className="font-medium underline underline-offset-2"
              >
                407 ETR’s published {upcomingSchedule.year} rates and fees
              </a>
              .
            </p>
          </section>
        )}
        <Suspense>
          <ClientApp
            gantries={gantries}
            interchanges={interchanges}
            highwayGeometry={highwayGeometry}
          />
        </Suspense>
      </main>
    </>
  );
}
