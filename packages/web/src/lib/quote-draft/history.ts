import { z } from "zod";
import { quoteDraftSchema, type QuoteDraft } from "./draft";

const DRAFT_KEY = "407QuoteDraft";
const historyDraftSchema = z.object({
  url: z.string(),
  draft: quoteDraftSchema,
});

export function readDraftFromHistory(state: unknown, url: string): QuoteDraft | undefined {
  if (typeof state !== "object" || state === null || !(DRAFT_KEY in state)) return;
  const saved = historyDraftSchema.safeParse(state[DRAFT_KEY]);
  if (saved.success && saved.data.url === url) return saved.data.draft;
}

export function saveDraftToHistory(draft: QuoteDraft, url: string) {
  const saved = quoteDraftSchema.safeParse(draft);
  if (!saved.success) return;
  try {
    window.history.replaceState({ ...window.history.state, [DRAFT_KEY]: { url, draft: saved.data } }, "");
  } catch {
    // Editing remains available if the browser refuses a history write.
  }
}
