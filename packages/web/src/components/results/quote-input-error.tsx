import { getSavedCommuteTripType } from "@/lib/build-commute-input";
import { getInterchangeById } from "@/lib/load-toll-points";
import { buildQuoteRecoveryUrl } from "@/lib/params";
import type { RampIssue } from "@/lib/quote-input-failure";
import { findReplacementRamp } from "@/lib/ramp-recovery";
import type { Query } from "@/lib/types";
import { ButtonLink } from "../ui/button";
import { Card, CardBody } from "../ui/card";

export function QuoteInputError({ message, entryId, exitId, mode, query, ramp }: {
  message: string;
  entryId: string;
  exitId: string;
  mode: "trip" | "commute";
  query: Query;
  ramp?: RampIssue;
}) {
  const entry = ramp && getInterchangeById(entryId);
  const exit = ramp && getInterchangeById(exitId);
  const tripType = mode === "commute" ? getSavedCommuteTripType(query) : undefined;
  const replacement = ramp && findReplacementRamp(entryId, exitId, ramp, tripType);
  const chooseUrl = buildQuoteRecoveryUrl(
    ramp?.field === "entry" ? "" : entryId,
    ramp?.field === "exit" ? "" : exitId,
    mode,
    query,
  );
  const replacementUrl = replacement && buildQuoteRecoveryUrl(
    ramp?.field === "entry" ? replacement.id : entryId,
    ramp?.field === "exit" ? replacement.id : exitId,
    mode,
    query,
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <Card>
        <CardBody>
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">
            {entry && exit ? `${entry.name} to ${exit.name}` : "Update this estimate"}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">{message}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
            {replacementUrl && replacement && (
              <ButtonLink variant="primary" href={replacementUrl}>
                {ramp?.field === "entry" ? "Enter at" : "Exit at"} {replacement.name}
              </ButtonLink>
            )}
            {replacementUrl ? (
              <a
                className="inline-flex min-h-10 items-center rounded-sm text-sm font-medium text-blue-700 underline decoration-blue-300 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                href={chooseUrl}
              >
                Choose another {ramp?.field === "entry" ? "entrance" : "exit"}
              </a>
            ) : (
              <ButtonLink variant="primary" href={chooseUrl}>
                {ramp ? `Choose another ${ramp.field === "entry" ? "entrance" : "exit"}` : "Open calculator"}
              </ButtonLink>
            )}
          </div>
        </CardBody>
      </Card>
    </main>
  );
}
