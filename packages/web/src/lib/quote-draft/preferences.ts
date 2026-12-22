import { quotePreferencesSchema, type QuotePreferences } from "./draft";

const storageKeys = {
  entryId: "407-entry",
  exitId: "407-exit",
  vehicleClassId: "407-vehicle-class",
  vehicleTransponder: "407-transponder",
  motorcycleAccount: "407-motorcycle-account-with-transponder",
} satisfies Record<keyof QuotePreferences, string>;

export const defaultQuotePreferences: QuotePreferences = {
  entryId: "25",
  exitId: "33",
  vehicleClassId: "light",
  vehicleTransponder: true,
  motorcycleAccount: false,
};

const preferenceFields = Object.keys(storageKeys) as Array<keyof QuotePreferences>;

export function readQuotePreferences(): QuotePreferences {
  const saved: Record<string, unknown> = {};
  for (const field of preferenceFields) {
    try {
      const value = window.localStorage.getItem(storageKeys[field]);
      if (value !== null) saved[field] = quotePreferencesSchema.shape[field].parse(JSON.parse(value));
    } catch {
      // A bad or inaccessible value should only fall back for that field.
    }
  }
  return { ...defaultQuotePreferences, ...saved };
}

export function saveQuotePreferences(changes: Partial<QuotePreferences>) {
  for (const field of preferenceFields) {
    if (changes[field] === undefined) continue;
    const value = quotePreferencesSchema.shape[field].safeParse(changes[field]);
    if (!value.success) continue;
    try {
      window.localStorage.setItem(storageKeys[field], JSON.stringify(value.data));
    } catch {
      // Editing the quote remains available when preference storage is blocked.
    }
  }
}
