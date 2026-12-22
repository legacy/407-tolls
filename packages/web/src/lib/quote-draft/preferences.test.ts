import { afterEach, expect, it, vi } from "vitest";
import { defaultQuotePreferences, readQuotePreferences, saveQuotePreferences } from "./preferences";

afterEach(() => vi.unstubAllGlobals());

it("restores valid preferences alongside removed ramps and malformed values", () => {
  const stored = new Map([
    ["407-entry", '"removed-ramp"'],
    ["407-exit", '"32"'],
    ["407-vehicle-class", '"unknown-vehicle"'],
    ["407-transponder", '"false"'],
    ["407-motorcycle-account-with-transponder", "true"],
  ]);
  vi.stubGlobal("window", { localStorage: { getItem: (key: string) => stored.get(key) ?? null } });

  expect(readQuotePreferences()).toEqual({ ...defaultQuotePreferences, exitId: "32", motorcycleAccount: true });
});

it("saves a valid preference without replacing another with an unknown ramp", () => {
  const setItem = vi.fn();
  vi.stubGlobal("window", { localStorage: { setItem } });

  saveQuotePreferences({ entryId: "bogus", exitId: "32" });

  expect(setItem.mock.calls).toEqual([["407-exit", '"32"']]);
});
