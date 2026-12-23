import { describe, expect, it } from "vitest";
import { formatRateChangeRange, getRateTrend } from "./upcoming-rates";

describe("formatRateChangeRange", () => {
  it.each([
    [182, 182, "trip", "$1.82 more per trip"],
    [-50, -50, "trip", "$0.50 less per trip"],
    [0, 0, "trip", "Same price for this trip"],
    [0, 0, "month", "No change"],
    [100, 250, "month", "$1.00–$2.50 more per month"],
    [-250, -100, "month", "$1.00–$2.50 less per month"],
    [0, 250, "month", "No change to $2.50 more per month"],
    [-250, 0, "month", "$2.50 less per month to no change"],
    [-100, 250, "month", "$1.00 less to $2.50 more per month"],
  ] as const)("describes %i to %i cents per %s", (low, high, unit, expected) => {
    expect(formatRateChangeRange(low, high, unit)).toBe(expected);
  });
});

describe("getRateTrend", () => {
  it.each([
    [[182, 200], "increase"],
    [[-182, -5], "decrease"],
    [[0, 200], "mixed"],
    [[-5, 200], "mixed"],
    [[0], "mixed"],
    [[], "mixed"],
  ] as const)("classifies %j as %s", (changes, expected) => {
    expect(getRateTrend(changes)).toBe(expected);
  });
});
