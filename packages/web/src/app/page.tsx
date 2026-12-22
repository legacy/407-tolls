import { Suspense } from "react";
import { getRateYear } from "@407-tolls/core";
import type { Metadata } from "next";
import { interchanges } from "@/data";
import { gantries } from "@/data/map";
import { ClientApp } from "@/components/client-app";
import { BASE_URL } from "@/lib/constants";
import { getVisibleRateChange } from "@/lib/upcoming-rate-change";

export const metadata: Metadata = {
  alternates: { canonical: BASE_URL },
};

export default function Home() {
  const now = Date.now();
  const upcomingSchedule = getVisibleRateChange(now);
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
        <Suspense>
          <ClientApp
            showMap={gantries.length > 0}
            interchanges={interchanges}
            rateYear={getRateYear(now)}
            upcomingRateChange={upcomingSchedule}
          />
        </Suspense>
      </main>
    </>
  );
}
