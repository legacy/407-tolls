import type { Direction } from "@407-tolls/core";

export type RampIssue = { field: "entry" | "exit"; direction: Direction };

type QuoteInputFailure = { ok: false; error: string; ramp?: RampIssue };

export function quoteInputFailure(error: string, ramp?: RampIssue): QuoteInputFailure {
  return { ok: false, error, ramp };
}
