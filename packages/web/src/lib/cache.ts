import { getCalendarYear, getNextRateSchedule, getRateYear, type RateYear } from "@407-tolls/core";

const freshSeconds = 3600;
const staleSeconds = 86400;

export function getRateCacheHeaders(rateYear: RateYear) {
  const now = Date.now();
  const next = getNextRateSchedule(now);
  const untilChange = next ? next.effectiveAt - now : Infinity;
  const canCache = rateYear === getRateYear(now) && rateYear === getCalendarYear(now) &&
    untilChange > (freshSeconds + staleSeconds) * 1000;
  return {
    "Cache-Control": !canCache
      ? "no-store"
      : `public, max-age=${freshSeconds}, stale-while-revalidate=${staleSeconds}`,
  };
}
