import { afterEach, expect, it, vi } from "vitest";
import { GET as getToll } from "@/app/api/toll/route";
import { GET as getCommute } from "@/app/api/commute/route";
import { buildCommuteApiUrl, buildTollApiUrl } from "../params";

const rollover = Date.parse("2027-01-01T05:00:00Z");
const cacheable = "public, max-age=3600, stale-while-revalidate=86400";
const route = { entryId: "25", exitId: "33", vehicleClassId: "light", hasTransponder: true } as const;
const origin = "http://localhost";

afterEach(() => vi.useRealTimers());

it.each([
  {
    name: "trip",
    getQuote: getToll,
    url: buildTollApiUrl({ ...route, dayType: "weekday", slot: "7am" }, 2026),
    prices: { 2026: { totalCents: 1802 }, 2027: { totalCents: 2142 } },
  },
  {
    name: "commute",
    getQuote: getCommute,
    url: buildCommuteApiUrl({
      ...route,
      tripType: "round_trip",
      commuteDays: [1, 2, 3, 4, 5],
      goSlot: "7am",
      returnSlot: "330pm",
      weekendGoSlot: "10am",
      weekendReturnSlot: "7pm",
    }, 2026),
    prices: { 2026: { perMonthCents: 76239 }, 2027: { perMonthCents: 90682 } },
  },
])("pins the $name price and cache policy across rollover", async ({ name, getQuote, url, prices }) => {
  const incoming = new URL(url, origin);
  expect(incoming.searchParams.get("rateYear")).toBe("2026");
  vi.useFakeTimers({ toFake: ["Date"] });

  for (const activeYear of [2026, 2027] as const) {
    vi.setSystemTime(activeYear === 2026 ? rollover - 1 : rollover);
    for (const requestedYear of [2026, 2027, undefined] as const) {
      if (requestedYear === undefined) incoming.searchParams.delete("rateYear");
      else incoming.searchParams.set("rateYear", String(requestedYear));

      const response = await getQuote(new Request(incoming));
      expect(response.status).toBe(200);
      const body = await response.json();
      const year = requestedYear ?? activeYear;
      expect(name === "commute" ? body.estimate : body).toMatchObject({ rateYear: year, ...prices[year] });
      expect(response.headers.get("Cache-Control")).toBe(
        requestedYear === undefined && activeYear === 2026 ? "no-store" : cacheable,
      );
    }
  }
});

it("rejects an invalid or repeated year and validates time windows against the requested schedule", async () => {
  const trip = new URL("/api/toll?entry=25&exit=33&slot=1230pm", origin);
  for (const query of ["rateYear=2028", "rateYear=2027&rateYear=2026", "rateYear=2026"]) {
    expect((await getToll(new Request(`${trip}&${query}`))).status).toBe(400);
  }
  expect((await getToll(new Request(`${trip}&rateYear=2027`))).status).toBe(200);
});
