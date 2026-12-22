import type { TimeSlotCost } from "@407-tolls/core";
import { expect, it } from "vitest";
import { getTripTimeSavings } from "./trip-time-savings";

const prices = [
  { dayType: "weekday", slot: "7am", label: "7:00am - 9:30am", totalCents: 1802 },
  { dayType: "weekday", slot: "330pm", label: "3:30pm - 6:00pm", totalCents: 1899 },
  { dayType: "weekday", slot: "9pm", label: "9:00pm - 5:00am", totalCents: 863 },
  { dayType: "weekend_or_holiday", slot: "10am", label: "10:00am - 7:00pm", totalCents: 1010 },
  { dayType: "weekend_or_holiday", slot: "9pm", label: "9:00pm - 8:30am", totalCents: 700 },
] as const satisfies readonly TimeSlotCost[];

it.each([
  { current: prices[0], best: prices[2], savingsCents: 939 },
  { current: prices[2], best: prices[2], savingsCents: 0 },
  { current: prices[3], best: prices[4], savingsCents: 310 },
])("compares $current.dayType $current.slot with prices for that day type", ({ current, best, savingsCents }) => {
  expect(getTripTimeSavings(prices, current)).toEqual({ current, best, savingsCents });
});

it("omits savings when the selected price is missing", () => {
  expect(getTripTimeSavings(prices, { dayType: "weekday", slot: "1230pm" })).toBeUndefined();
});
