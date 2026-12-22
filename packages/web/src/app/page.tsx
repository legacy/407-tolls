import { Suspense } from "react";
import { getRateYear, TOLL_TIME_ZONE } from "@407-tolls/core";
import type { Metadata } from "next";
import { gantries, interchanges, highwayGeometry } from "@/data";
import { ClientApp } from "@/components/client-app";
import { BASE_URL } from "@/lib/constants";
import { getVisibleRateChange } from "@/lib/upcoming-rate-change";

export const metadata: Metadata = {
  alternates: { canonical: BASE_URL },
};

export default function Home() {
  const now = Date.now();
  const upcomingSchedule = getVisibleRateChange(now);
  const effectiveDate = upcomingSchedule && new Intl.DateTimeFormat("en-CA", {
    month: "long",
    day: "numeric",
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
            className="mb-4 flex flex-col items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div>
              <h2 id="rate-update-heading" className="font-semibold">
                {upcomingSchedule.year} toll rates take effect {effectiveDate}
              </h2>
              <p className="mt-1 text-amber-900">
                Estimates will update automatically when the new rates take effect.
              </p>
            </div>
            <a
              href="https://www.407etr.com/en/rates"
              className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded text-sm font-medium underline decoration-amber-500 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
            >
              View published rates and fees <span aria-hidden="true">↗</span>
            </a>
          </section>
        )}
        <Suspense>
          <ClientApp
            gantries={gantries}
            interchanges={interchanges}
            highwayGeometry={highwayGeometry}
            rateYear={getRateYear(now)}
            upcomingRateChange={upcomingSchedule}
          />
        </Suspense>
      </main>
    </>
  );
}
