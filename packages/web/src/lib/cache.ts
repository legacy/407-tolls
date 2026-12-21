import { getNextRateSchedule } from "@407-tolls/core";

const freshSeconds = 3600;
const staleSeconds = 86400;

export function getRateCacheHeaders() {
  const now = Date.now();
  const next = getNextRateSchedule(now);
  const untilChange = next ? next.effectiveAt - now : Infinity;
  return {
    "Cache-Control": untilChange > 0 && untilChange <= (freshSeconds + staleSeconds) * 1000
      ? "no-store"
      : `public, max-age=${freshSeconds}, stale-while-revalidate=${staleSeconds}`,
  };
}
