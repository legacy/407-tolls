import { expect, it, vi } from "vitest";
import { GET as getCommuteThumbnail } from "@/app/api/og/commute/route";
import { GET as getTripThumbnail } from "@/app/api/og/trip/route";
import { buildCommuteOgImageUrl, buildTripOgImageUrl } from "./og";

vi.mock("./og", async (importOriginal) => ({
  ...await importOriginal<typeof import("./og")>(),
  loadFonts: async () => [],
}));

it.each([
  { mode: "trip", buildUrl: buildTripOgImageUrl, getImage: getTripThumbnail },
  { mode: "commute", buildUrl: buildCommuteOgImageUrl, getImage: getCommuteThumbnail },
])("generates a pinned $mode thumbnail URL and accepts an omitted year", async ({ mode, buildUrl, getImage }) => {
  const route = "jane-street-to-highway-404";
  const url = buildUrl(route, { route: "other", rateYear: "2026", v: "2026", transponder: "true" }, 2027);
  expect(url).toBe(`/api/og/${mode}?route=${route}&rateYear=2027&transponder=true`);

  const base = `http://localhost/api/og/${mode}?route=${route}`;
  for (const suffix of ["&rateYear=2028", "&rateYear=2026&rateYear=2027"]) {
    const response = await getImage(new Request(base + suffix));
    expect(response.status, suffix).toBe(400);
  }

  const response = await getImage(new Request(base));
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600, stale-while-revalidate=86400");
});
