import type { CommuteRateComparisonChoices } from "@407-tolls/core";

type CommuteRateQuote = CommuteRateComparisonChoices["quotes"][number];

export function getCommuteRateRange(
  quotes: readonly CommuteRateQuote[],
  { departure, returnSlot }: { departure: string; returnSlot: string },
) {
  let lowest: CommuteRateQuote | undefined;
  let highest: CommuteRateQuote | undefined;

  for (const quote of quotes) {
    if ((departure && quote.departure !== departure) || (returnSlot && quote.returnSlot !== returnSlot)) continue;
    if (!lowest || quote.nextCents < lowest.nextCents) lowest = quote;
    if (!highest || quote.nextCents > highest.nextCents) highest = quote;
  }

  return lowest && highest ? { lowest, highest } : undefined;
}
