import type { ResolvedTimeSlot, TimeSlotCost } from "@407-tolls/core";

export function getTripTimeSavings(data: readonly TimeSlotCost[], selected: ResolvedTimeSlot) {
  const sameDayType = data.filter(({ dayType }) => dayType === selected.dayType);
  const current = sameDayType.find(({ slot }) => slot === selected.slot);
  if (!current) return undefined;

  const best = sameDayType.reduce((lowest, candidate) =>
    candidate.totalCents < lowest.totalCents ? candidate : lowest, current,
  );
  return { current, best, savingsCents: current.totalCents - best.totalCents };
}
