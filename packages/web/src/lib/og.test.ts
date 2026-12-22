import { expect, it } from "vitest";
import { GET as getCommuteThumbnail } from "@/app/api/og/commute/route";
import { GET as getTripThumbnail } from "@/app/api/og/trip/route";
import { buildCommuteOgImageUrl, buildTripOgImageUrl } from "./og";

it.each([
  { mode: "trip", buildUrl: buildTripOgImageUrl, getImage: getTripThumbnail },
  { mode: "commute", buildUrl: buildCommuteOgImageUrl, getImage: getCommuteThumbnail },
])("generates a pinned $mode thumbnail URL and requires one explicit year", async ({ mode, buildUrl, getImage }) => {
  const route = "jane-street-to-highway-404";
  const url = buildUrl(route, { route: "other", rateYear: "2026", v: "2026", transponder: "true" }, 2027);
  expect(url).toBe(`/api/og/${mode}?route=${route}&rateYear=2027&transponder=true`);

  const base = `http://localhost/api/og/${mode}?route=${route}`;
  for (const suffix of ["", "&v=2027", "&rateYear=2028", "&rateYear=2026&rateYear=2027"]) {
    const response = await getImage(new Request(base + suffix));
    expect(response.status, suffix || "missing year").toBe(400);
  }
});
