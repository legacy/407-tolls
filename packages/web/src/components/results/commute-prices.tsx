import type { CommuteEstimate, CommuteRateComparison } from "@407-tolls/core";
import { CommutePriceSummary } from "./commute-price-summary";
import { CommuteRateWindowPicker } from "./commute-rate-window-picker";
import { UpcomingCommutePanel } from "./upcoming-commute-panel";

export function CommutePrices({
  estimate,
  accountFeeCents,
  comparison,
  timing,
}: {
  estimate: CommuteEstimate;
  accountFeeCents: number;
  comparison?: CommuteRateComparison;
  timing?: React.ReactNode;
}) {
  const upcoming = comparison && "nextCents" in comparison ? comparison : undefined;
  const choices = comparison && "quotes" in comparison ? comparison : undefined;

  return (
    <div className="space-y-3">
      <CommutePriceSummary estimate={estimate} accountFeeCents={accountFeeCents} hasComparison={!!comparison} />
      {timing}
      {upcoming && <UpcomingCommutePanel effectiveAt={upcoming.effectiveAt} lowest={upcoming} />}
      {choices && (
        <CommuteRateWindowPicker
          key={`${choices.effectiveAt}:${choices.departureWindows.map(({ slot }) => slot).join(",")}:${choices.returnWindows.map(({ slot }) => slot).join(",")}`}
          comparison={choices}
        />
      )}
    </div>
  );
}
