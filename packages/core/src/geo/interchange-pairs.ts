// Both directions of these pairs were rejected by 407 ETR's trip calculator
// on 2026-12-22: https://www.407etr.com/en/trip-calculator
const unavailablePairs = new Set([
  "19:20", // Highway 427 and Highway 27
  "24:25", // Highway 400 and Jane Street
  "33:34", // Highway 404 and Woodbine Avenue
]);

export function isUnavailableInterchangePair(entryId: string, exitId: string): boolean {
  const key = entryId < exitId ? `${entryId}:${exitId}` : `${exitId}:${entryId}`;
  return unavailablePairs.has(key);
}
