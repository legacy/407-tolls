import { expect, it } from "vitest";
import type { RouteInput } from "../types";
import { getAllBreakdowns } from "./toll-cache";

it("keeps recently used routes and recomputes evicted quotes with the same prices", () => {
  const route = {
    entryKm: 1,
    exitKm: 2,
    entryZone: 1,
    exitZone: 1,
    vehicleClassId: "light",
    direction: "eastbound",
    hasTransponder: true,
  } satisfies RouteInput;

  const recent = getAllBreakdowns(route, 2026);
  const coldRoute = { ...route, exitKm: 3 };
  const cold = getAllBreakdowns(coldRoute, 2026);
  for (let index = 0; index < 254; index++) {
    getAllBreakdowns({ ...route, exitKm: 4 + index / 1000 }, 2026);
  }

  expect(getAllBreakdowns(route, 2026)).toBe(recent);
  getAllBreakdowns({ ...route, exitKm: 5 }, 2026);
  expect(getAllBreakdowns(route, 2026)).toBe(recent);

  const recomputed = getAllBreakdowns(coldRoute, 2026);
  expect(recomputed).not.toBe(cold);
  expect(recomputed).toEqual(cold);
});
