import { afterEach, expect, it, vi } from "vitest";
import { GET as getCommuteThumbnail } from "@/app/api/og/commute/route";
import { GET as getHomeThumbnail } from "@/app/api/og/home/route";
import { GET as getTripThumbnail } from "@/app/api/og/trip/route";
import { buildCommuteOgImageUrl, buildTripOgImageUrl } from "./og";

afterEach(() => vi.restoreAllMocks());

it.each([
  { mode: "trip", buildUrl: buildTripOgImageUrl, getImage: getTripThumbnail },
  { mode: "commute", buildUrl: buildCommuteOgImageUrl, getImage: getCommuteThumbnail },
])("pins the $mode thumbnail URL and renders offline with an omitted year", async ({ mode, buildUrl, getImage }) => {
  const route = "jane-street-to-highway-404";
  const url = buildUrl(route, { route: "other", rateYear: "2026", v: "2026", transponder: "true" }, 2027);
  expect(url).toBe(`/api/og/${mode}?route=${route}&rateYear=2027&transponder=true`);

  const base = `http://localhost/api/og/${mode}?route=${route}`;
  for (const suffix of ["&rateYear=2028", "&rateYear=2026&rateYear=2027"]) {
    const response = await getImage(new Request(base + suffix));
    expect(response.status, suffix).toBe(400);
  }

  const fetchMock = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network unavailable"));
  const response = await getImage(new Request(base));
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe("image/png");
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600, stale-while-revalidate=86400");
  const image = new Uint8Array(await response.arrayBuffer());
  expect(image.subarray(0, 8)).toEqual(Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10));
  expect(fetchMock).not.toHaveBeenCalled();
});

it("renders the generic thumbnail without a remote glyph lookup", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Network unavailable"));
  const response = await getHomeThumbnail();
  expect(response.status).toBe(200);
  expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  expect(fetchMock).not.toHaveBeenCalled();
});
