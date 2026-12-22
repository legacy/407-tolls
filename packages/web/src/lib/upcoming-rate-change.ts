import { getUpcomingRateChange } from "@407-tolls/core";
import { isFeatureEnabled } from "./feature-flags";

export function getVisibleRateChange(now: number) {
  return isFeatureEnabled("upcomingRateNotice") ? getUpcomingRateChange(now) : undefined;
}
