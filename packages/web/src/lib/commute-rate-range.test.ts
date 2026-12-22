import type { CommuteRateComparisonChoices } from "@407-tolls/core";
import { expect, it } from "vitest";
import { getCommuteRateRange } from "./commute-rate-range";

it("narrows the monthly range as each split leg is chosen", () => {
  const quotes = [
    { departure: "1030am", returnSlot: "1030am", nextCents: 12000, changeCents: 2000 },
    { departure: "1030am", returnSlot: "1230pm", nextCents: 13000, changeCents: 3000 },
    { departure: "1230pm", returnSlot: "1030am", nextCents: 12500, changeCents: 2500 },
    { departure: "1230pm", returnSlot: "1230pm", nextCents: 13500, changeCents: 3500 },
  ] as const satisfies readonly CommuteRateComparisonChoices["quotes"][number][];

  expect(getCommuteRateRange(quotes, { departure: "", returnSlot: "" })).toEqual({ lowest: quotes[0], highest: quotes[3] });
  expect(getCommuteRateRange(quotes, { departure: "", returnSlot: "1230pm" })).toEqual({ lowest: quotes[1], highest: quotes[3] });
  expect(getCommuteRateRange(quotes, { departure: "1030am", returnSlot: "" })).toEqual({ lowest: quotes[0], highest: quotes[1] });
  expect(getCommuteRateRange(quotes, { departure: "1030am", returnSlot: "1230pm" })).toEqual({ lowest: quotes[1], highest: quotes[1] });
});
