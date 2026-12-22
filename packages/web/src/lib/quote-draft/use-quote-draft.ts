"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RateYear } from "@407-tolls/core";
import { createQuoteDraft, getLinkedPreferences, withAvailableTimeSlots, type QuoteDraft } from "./draft";
import { readDraftFromHistory, saveDraftToHistory } from "./history";
import { defaultQuotePreferences, readQuotePreferences, saveQuotePreferences } from "./preferences";

export function useQuoteDraft(search: string, rateYear: RateYear) {
  const [{ draft, restored }, setSnapshot] = useState(() => ({
    draft: createQuoteDraft(search, rateYear, defaultQuotePreferences),
    restored: false,
  }));
  const current = useRef(draft);

  useLayoutEffect(() => {
    const url = window.location.pathname + window.location.search;
    function restore() {
      if (window.location.pathname + window.location.search !== url) return;
      const saved = readDraftFromHistory(window.history.state, url);
      const next = saved
        ? withAvailableTimeSlots(saved, rateYear)
        : createQuoteDraft(search, rateYear, readQuotePreferences());
      current.current = next;
      setSnapshot({ draft: next, restored: true });
      if (!saved) {
        const { entryId, exitId, ...options } = getLinkedPreferences(search);
        saveQuotePreferences({ ...options, ...(entryId && { entryId }), ...(exitId && { exitId }) });
      }
    }

    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [search, rateYear]);

  const updateDraft = useCallback((changes: Partial<QuoteDraft>) => {
    const next = { ...current.current, ...changes };
    current.current = next;
    saveDraftToHistory(next, window.location.pathname + window.location.search);
    saveQuotePreferences(changes);
    setSnapshot({ draft: next, restored: true });
  }, []);

  return { draft, restored, updateDraft };
}
