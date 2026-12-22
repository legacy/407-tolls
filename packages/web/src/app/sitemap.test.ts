import { expect, it } from "vitest";
import sitemap from "./sitemap";

it("lists Weston Road eastbound exits and westbound entries only", () => {
  const paths = new Set(sitemap().map(({ url }) => new URL(url).pathname));

  for (const mode of ["trip", "commute"]) {
    expect(paths.has(`/${mode}/pine-valley-drive-to-weston-road`)).toBe(true);
    expect(paths.has(`/${mode}/weston-road-to-pine-valley-drive`)).toBe(true);
    expect(paths.has(`/${mode}/weston-road-to-highway-404`)).toBe(false);
    expect(paths.has(`/${mode}/highway-404-to-weston-road`)).toBe(false);
  }
});
