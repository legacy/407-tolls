import { afterEach, expect, it, vi } from "vitest";
import { createQuoteDraft, withAvailableTimeSlots, type QuoteDraft } from "./draft";
import { readDraftFromHistory, saveDraftToHistory } from "./history";
import { defaultQuotePreferences } from "./preferences";

afterEach(() => vi.unstubAllGlobals());

it("stores even an incomplete quote on its own history entry without changing the URL or router data", () => {
  const url = "/?entry=25&exit=33&mode=trip&day=weekday&slot=7am";
  const draft: QuoteDraft = {
    ...createQuoteDraft(url.slice(2), 2026, defaultQuotePreferences),
    mode: "commute",
    entryId: "",
    commuteDays: [1, 2, 3, 4],
  };
  const routerState = { routerMarker: "keep" };
  const history = {
    state: routerState,
    replaceState: vi.fn(),
  };
  vi.stubGlobal("window", { history });

  saveDraftToHistory(draft, url);

  const call = history.replaceState.mock.calls[0];
  expect(call).toEqual([expect.objectContaining(routerState), ""]);
  expect(readDraftFromHistory(call?.[0], url)).toEqual(draft);
  expect(readDraftFromHistory(call?.[0], "/?mode=trip")).toBeUndefined();
});

it("clears an unavailable time from a saved draft under another rate year", () => {
  const draft = createQuoteDraft(
    "mode=commute&entry=25&exit=33&days=1,3&departure=1230pm&return=6pm",
    2027,
    defaultQuotePreferences,
  );

  expect(withAvailableTimeSlots(draft, 2026)).toEqual({ ...draft, goWeekdaySlot: "" });
});

it("rejects an unknown ramp when saving or restoring a history entry", () => {
  const url = "/?entry=bogus&exit=33";
  const draft = createQuoteDraft(url.slice(2), 2026, defaultQuotePreferences);
  const history = {
    state: { "407QuoteDraft": { url, draft } },
    replaceState: vi.fn(),
  };
  vi.stubGlobal("window", { history });

  expect(readDraftFromHistory(history.state, url)).toBeUndefined();
  saveDraftToHistory(draft, url);
  expect(history.replaceState).not.toHaveBeenCalled();
});
