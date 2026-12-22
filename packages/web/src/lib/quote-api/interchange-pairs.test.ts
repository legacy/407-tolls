import { expect, it } from "vitest";
import { GET as getCommute } from "@/app/api/commute/route";
import { GET as getToll } from "@/app/api/toll/route";

it.each([
  ["19", "20"], ["20", "19"],
  ["24", "25"], ["25", "24"],
  ["33", "34"], ["34", "33"],
])("rejects the verified unavailable %s to %s direction in both quote endpoints", async (entry, exit) => {
  const query = new URLSearchParams({ entry, exit, rateYear: "2026" });
  const [trip, commute] = await Promise.all([
    getToll(new Request(`http://localhost/api/toll?${query}`)),
    getCommute(new Request(`http://localhost/api/commute?${query}`)),
  ]);

  for (const response of [trip, commute]) {
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: expect.stringContaining("Try a different entrance or exit."),
    });
  }
});

it("omits Highway 427 as an entrance to Highway 27 while still suggesting it as an exit from Goreway", async () => {
  const response = await getCommute(new Request(
    "http://localhost/api/commute?entry=18&exit=20&rateYear=2026&transponder=true",
  ));

  expect(response.status).toBe(200);
  const { nearby } = await response.json();
  expect(nearby.alternatives).not.toContainEqual(expect.objectContaining({
    role: "entry",
    interchange: expect.objectContaining({ id: "19" }),
  }));
  expect(nearby.alternatives).toContainEqual(expect.objectContaining({
    role: "exit",
    interchange: expect.objectContaining({ id: "19" }),
  }));
});
