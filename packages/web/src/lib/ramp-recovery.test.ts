import { expect, it, vi } from "vitest";
import { findReplacementRamp } from "./ramp-recovery";

vi.mock("@/data", async (importOriginal) => {
  const { interchanges } = await importOriginal<typeof import("@/data")>();
  return {
    interchanges: interchanges.map((interchange) => interchange.id === "17"
      ? { ...interchange, eastbound: { ...interchange.eastbound, hasOffRamp: false } }
      : interchange),
  };
});

it("skips a replacement with a missing return ramp for a round-trip commute", () => {
  const issue = { field: "entry", direction: "westbound" } as const;
  expect(findReplacementRamp("16", "15", issue, "one_way")?.name).toBe("Airport Road");
  expect(findReplacementRamp("16", "15", issue, "round_trip")?.name).toBe("Highway 427");
});
