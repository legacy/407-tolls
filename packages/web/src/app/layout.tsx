import type { Metadata, Viewport } from "next";
import { getRateYear, getCalendarYear, getRateNotice, getNextRateSchedule, getNextYearStart } from "@407-tolls/core";
import { RateYearRollover } from "@/components/rate-year-rollover";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Header } from "@/components/ui/header";
import { Footer } from "@/components/ui/footer";
import { BASE_URL } from "@/lib/constants";
import { isFeatureEnabled } from "@/lib/feature-flags";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

// Render the applicable schedule at request time, including on New Year’s Day.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1222",
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "407 ETR Toll Calculator — Estimate Trip & Commute Costs",
    template: "%s | 407 ETR Toll Calculator",
  },
  description:
    "Calculate 407 ETR toll costs for any route. Compare transponder savings, estimate commute costs, and find the cheapest on-ramps.",
  icons: {
    icon: "/favicon.svg",
    apple: "/apple-icon.png",
  },
  manifest: "/manifest.json",
  openGraph: {
    type: "website",
    siteName: "407 ETR Toll Calculator",
    images: [{ url: "/api/og/home", width: 1200, height: 630 }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const now = Date.now();
  const rateYear = getRateYear(now);
  const calendarYear = getCalendarYear(now);
  const notice = isFeatureEnabled("upcomingRateNotice") ? getRateNotice(now) : undefined;
  const nextTransitionAt = Math.min(
    getNextRateSchedule(now)?.effectiveAt ?? Infinity,
    getNextYearStart(calendarYear),
    notice && !notice.visible ? notice.startsAt : Infinity,
  );

  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
        <Header rateYear={rateYear} />
        <RateYearRollover serverNow={now} nextTransitionAt={nextTransitionAt} />
        {rateYear < calendarYear && (
          <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
            <aside
              aria-labelledby="missing-schedule-heading"
              className="flex flex-col items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
            >
              <div>
                <h2 id="missing-schedule-heading" className="text-sm font-semibold leading-5 text-amber-950">
                  {calendarYear} rates aren’t loaded yet
                </h2>
                <p className="mt-0.5 text-sm leading-5 text-amber-900">
                  Estimates use {rateYear} rates. Your actual toll may differ.
                </p>
              </div>
              <a
                href="https://www.407etr.com/en/rates"
                className="shrink-0 rounded-md text-sm font-semibold text-amber-950 underline decoration-amber-400 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
              >
                View official rates <span aria-hidden="true">↗</span>
              </a>
            </aside>
          </div>
        )}
        {children}
        <Footer />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
