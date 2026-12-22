import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { watchRateTransition } from "./watch-rate-transition";

const decemberNotice = Date.parse("2026-12-01T00:00:00-05:00");
const januaryRates = Date.parse("2027-01-01T00:00:00-05:00");

const reload = vi.fn();
const showRefresh = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "performance", "setTimeout", "clearTimeout"] });
  reload.mockClear();
  showRefresh.mockClear();

  const storage = new Map<string, string>();
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    location: { reload },
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  }));
  vi.stubGlobal("document", new EventTarget());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("reloads once at each server boundary in the same tab despite changes to the device clock", () => {
  vi.setSystemTime(new Date("2027-06-01"));
  const stopDecemberWatch = watchRateTransition(decemberNotice - 1000, decemberNotice, showRefresh);
  vi.advanceTimersByTime(999);
  expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(reload).toHaveBeenCalledTimes(1);
  stopDecemberWatch();

  // The server still returns the pre-notice page after the first reload.
  const stopStaleWatch = watchRateTransition(decemberNotice - 1000, decemberNotice, showRefresh);
  vi.advanceTimersByTime(1000);
  expect(reload).toHaveBeenCalledTimes(1);
  expect(showRefresh).toHaveBeenCalledOnce();
  stopStaleWatch();

  vi.setSystemTime(new Date("2025-06-01"));
  const stopJanuaryWatch = watchRateTransition(januaryRates - 1000, januaryRates, showRefresh);
  vi.advanceTimersByTime(1000);
  expect(reload).toHaveBeenCalledTimes(2);
  stopJanuaryWatch();
});

it("offers manual refresh when storage cannot save the guard", () => {
  vi.spyOn(window.sessionStorage, "setItem").mockImplementation(() => {
    throw new DOMException("Storage is disabled", "SecurityError");
  });
  const stop = watchRateTransition(januaryRates - 1000, januaryRates, showRefresh);
  vi.advanceTimersByTime(1000);
  window.dispatchEvent(new Event("pageshow"));
  document.dispatchEvent(new Event("visibilitychange"));

  expect(reload).not.toHaveBeenCalled();
  expect(showRefresh).toHaveBeenCalledOnce();
  stop();
});
