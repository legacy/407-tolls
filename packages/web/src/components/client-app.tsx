"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { calculateQuote } from "@/lib/calculator/calculate-quote";
import { resolveInterchangeRoute } from "@/lib/load-toll-points";
import { buildCommuteShareUrl, buildTripShareUrl } from "@/lib/params";
import { useQuoteDraft } from "@/lib/quote-draft/use-quote-draft";
import type { QuoteDraft } from "@/lib/quote-draft/draft";
import type {
  Interchange,
  RateYear,
  UpcomingRateChange,
} from "@407-tolls/core";
import { CalculatorMap } from "./map/calculator-map";
import { RouteForm } from "./form/route-form";
import { TollBreakdownView } from "./results/toll-breakdown";
import { TimeChart } from "./results/time-chart";
import { CommuteBreakdown } from "./results/commute-breakdown";
import { NearbyComparisonView } from "./results/nearby-comparison";
import { UpcomingRateNotice } from "./upcoming-rate-notice";
import { Card } from "./ui/card";

function focusSection(section: HTMLElement | null) {
  section?.focus({ preventScroll: true });
  section?.scrollIntoView();
}

export function ClientApp({
  showMap,
  interchanges,
  rateYear,
  upcomingRateChange,
}: {
  showMap: boolean;
  interchanges: Interchange[];
  rateYear: RateYear;
  upcomingRateChange?: UpcomingRateChange;
}) {
  const searchParams = useSearchParams();
  const { draft, restored, updateDraft } = useQuoteDraft(searchParams.toString(), rateYear);
  const { entryId, exitId, mode } = draft;
  const [activeField, setActiveField] = useState<"entry" | "exit">("entry");
  const mapTarget = !entryId ? "entry" : !exitId ? "exit" : activeField;
  const formRegion = useRef<HTMLElement>(null);
  const mapRegion = useRef<HTMLElement>(null);
  const quote = useMemo(
    () => restored ? calculateQuote(draft, rateYear, interchanges, upcomingRateChange) : null,
    [draft, restored, rateYear, interchanges, upcomingRateChange],
  );
  const selectedRoute = useMemo(
    () => restored && entryId && exitId && resolveInterchangeRoute(entryId, exitId).ok ? { entryId, exitId } : null,
    [restored, entryId, exitId],
  );
  const routeError = quote?.kind === "invalid" ? quote.message : undefined;
  const rampIssue = quote?.kind === "invalid" ? quote.ramp : undefined;
  const hasRateComparison = (quote?.kind === "trip" || quote?.kind === "commute") && quote.rateComparison !== undefined;

  const handleInterchangeClick = useCallback(
    (interchangeId: string) => {
      // Clicking a selected entry deselects it
      if (interchangeId === entryId) {
        updateDraft({ entryId: "" });
        setActiveField("entry");
        return;
      }
      // Clicking a selected exit deselects it
      if (interchangeId === exitId) {
        updateDraft({ exitId: "" });
        setActiveField(entryId ? "exit" : "entry");
        return;
      }
      if (mapTarget === "entry") {
        updateDraft({ entryId: interchangeId });
        setActiveField("exit");
      } else {
        updateDraft({ exitId: interchangeId });
        setActiveField("entry");
      }
    },
    [mapTarget, entryId, exitId, updateDraft],
  );

  function handleModeChange(newMode: QuoteDraft["mode"]) {
    if (newMode === mode) return;
    updateDraft({ mode: newMode });
  }

  return (
    <>
      {upcomingRateChange && <UpcomingRateNotice schedule={upcomingRateChange} hasComparison={hasRateComparison} />}
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <section ref={formRegion} aria-label="Toll calculator" tabIndex={-1} className="scroll-mt-4 outline-none lg:col-span-2">
            <RouteForm
              interchanges={interchanges}
              draft={draft}
              onDraftChange={updateDraft}
              onEntryChange={(id) => { updateDraft({ entryId: id }); setActiveField("exit"); }}
              onExitChange={(id) => { updateDraft({ exitId: id }); setActiveField("entry"); }}
              onSwap={() => { updateDraft({ entryId: exitId, exitId: entryId }); setActiveField("entry"); }}
              onModeChange={handleModeChange}
              onChooseOnMap={showMap ? () => focusSection(mapRegion.current) : undefined}
              rateYear={rateYear}
              routeError={routeError}
              rampIssue={rampIssue}
              calculationError={quote?.kind === "error" ? quote.message : undefined}
            />
          </section>
          <div className="lg:col-span-3 space-y-6">
            {quote?.kind === "trip" ? (
              <>
                <TollBreakdownView
                  breakdown={quote.result}
                  rateComparison={quote.rateComparison}
                  shareUrl={buildTripShareUrl({
                    ...quote.selection,
                    vehicleClassId: quote.vehicleClassId,
                    hasTransponder: quote.hasTransponder,
                    dayType: quote.result.timeSlot.dayType,
                    slot: quote.result.timeSlot.slot,
                  })}
                  vehicleClassId={quote.vehicleClassId}
                  hasTransponder={quote.hasTransponder}
                />
                <TimeChart data={quote.result.byTimeSlot} selected={quote.result.timeSlot} />
              </>
            ) : quote?.kind === "commute" ? (
              <>
                <CommuteBreakdown
                  estimate={quote.estimate}
                  rateComparison={quote.rateComparison}
                  entryName={quote.entryName}
                  exitName={quote.exitName}
                  vehicleClassId={quote.vehicleClassId}
                  tripType={quote.tripType}
                  commuteDays={quote.commuteDays}
                  hasTransponder={quote.hasTransponder}
                  shareUrl={buildCommuteShareUrl({
                    ...quote.selection,
                    ...quote.shareParams,
                    vehicleClassId: quote.vehicleClassId,
                    tripType: quote.tripType,
                    commuteDays: quote.commuteDays,
                    hasTransponder: quote.hasTransponder,
                  })}
                />
                <NearbyComparisonView
                  comparison={quote.nearby}
                  entryName={quote.entryName}
                  exitName={quote.exitName}
                  onAlternativeClick={(role, id) => updateDraft(role === "entry" ? { entryId: id } : { exitId: id })}
                />
              </>
            ) : (
              <Card className="flex h-full items-center justify-center p-12">
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                    <svg
                      className="h-6 w-6 text-slate-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-slate-500">
                    {routeError ? "Estimate unavailable" : "Select your route"}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    {rampIssue ? "Update the highlighted interchange to get an estimate." : routeError ?? "Pick entry and exit interchanges or click the map"}
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>

        {showMap && (
          <section ref={mapRegion} aria-label="Route map" tabIndex={-1} className="scroll-mt-4 outline-none lg:order-first">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 lg:hidden">
              <h2 className="text-sm font-semibold text-slate-900">Route map</h2>
              <button
                type="button"
                className="inline-flex min-h-11 cursor-pointer items-center rounded text-sm font-medium text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                onClick={() => focusSection(formRegion.current)}
              >
                Back to calculator
              </button>
            </div>
            <CalculatorMap
              calculatorReady={restored}
              interchanges={interchanges}
              selectedRoute={selectedRoute}
              onInterchangeClick={handleInterchangeClick}
              selectionTarget={mapTarget}
              entryId={entryId}
              exitId={exitId}
            />
          </section>
        )}
      </div>
    </>
  );
}
