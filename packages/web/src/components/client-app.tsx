"use client";

import { useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useLocalStorage } from "@/lib/use-local-storage";
import { searchParamsToQuery } from "@/lib/quote-input";
import type {
  TollPoint,
  Interchange,
  RateYear,
  UpcomingRateChange,
} from "@407-tolls/core";
import { HighwayMap } from "./map/highway-map";
import { ZoneLegend } from "./map/zone-legend";
import { RouteForm, type CommuteFormResult, type FormMode, type TripFormResult } from "./form/route-form";
import { TollBreakdownView } from "./results/toll-breakdown";
import { TimeChart } from "./results/time-chart";
import { CommuteBreakdown } from "./results/commute-breakdown";
import { NearbyComparisonView } from "./results/nearby-comparison";
import { Card } from "./ui/card";

export function ClientApp({
  gantries,
  interchanges,
  highwayGeometry,
  rateYear,
  upcomingRateChange,
}: {
  gantries: TollPoint[];
  interchanges: Interchange[];
  highwayGeometry: Array<[number, number]>;
  rateYear: RateYear;
  upcomingRateChange?: UpcomingRateChange;
}) {
  const searchParams = useSearchParams();
  const urlEntry = searchParams.get("entry") ?? undefined;
  const urlExit = searchParams.get("exit") ?? undefined;
  const urlMode = searchParams.get("mode");
  const query = searchParamsToQuery(searchParams);

  const [entryId, setEntryId] = useLocalStorage("407-entry", "25", urlEntry);
  const [exitId, setExitId] = useLocalStorage("407-exit", "33", urlExit);
  const [activeField, setActiveField] = useState<"entry" | "exit">("entry");
  const [mode, setMode] = useState<FormMode>(urlMode === "commute" ? "commute" : "single");
  const [tollResult, setTollResult] = useState<TripFormResult | null>(null);
  const [commuteResult, setCommuteResult] = useState<CommuteFormResult | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<{
    entryId: string;
    exitId: string;
  } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const handleTollResult = useCallback((args: TripFormResult | null, error?: string) => {
    setRouteError(error ?? null);
    setTollResult(args);
    if (args) setCommuteResult(null);
    setSelectedRoute(args ? { entryId: args.entryId, exitId: args.exitId } : null);
  }, []);

  const handleCommuteResult = useCallback((args: CommuteFormResult | null, error?: string) => {
    setRouteError(error ?? null);
    setCommuteResult(args);
    if (args) setTollResult(null);
    setSelectedRoute(args ? { entryId: args.entryId, exitId: args.exitId } : null);
  }, []);

  const handleInterchangeClick = useCallback(
    (interchangeId: string) => {
      // Clicking a selected entry deselects it
      if (interchangeId === entryId) {
        setEntryId("");
        setActiveField("entry");
        return;
      }
      // Clicking a selected exit deselects it
      if (interchangeId === exitId) {
        setExitId("");
        setActiveField(entryId ? "exit" : "entry");
        return;
      }
      // Fill entry first if empty, otherwise use activeField
      if (!entryId || activeField === "entry") {
        setEntryId(interchangeId);
        setActiveField("exit");
      } else {
        setExitId(interchangeId);
        setActiveField("entry");
      }
    },
    [activeField, entryId, exitId, setEntryId, setExitId],
  );

  function handleModeChange(newMode: FormMode) {
    setMode(newMode);
    setTollResult(null);
    setCommuteResult(null);
  }

  return (
    <div className="space-y-6">
      {gantries.length > 0 && (
        <Card>
          <div className="p-1">
            <HighwayMap
              gantries={gantries}
              interchanges={interchanges}
              highwayGeometry={highwayGeometry}
              selectedRoute={selectedRoute}
              onInterchangeClick={handleInterchangeClick}
              entryId={entryId}
              exitId={exitId}
            />
          </div>
          <div className="px-5 py-3">
            <ZoneLegend />
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <RouteForm
            interchanges={interchanges}
            entryId={entryId}
            exitId={exitId}
            onEntryChange={(id) => { setEntryId(id); setActiveField("exit"); }}
            onExitChange={(id) => { setExitId(id); setActiveField("entry"); }}
            mode={mode}
            onModeChange={handleModeChange}
            onTollResult={handleTollResult}
            onCommuteResult={handleCommuteResult}
            rateYear={rateYear}
            upcomingRateChange={upcomingRateChange}
            initialQuery={query}
          />
        </div>
        <div className="lg:col-span-3 space-y-6">
          {mode === "single" && tollResult ? (
            <>
              <TollBreakdownView
                breakdown={tollResult.result}
                rateComparison={tollResult.rateComparison}
                entryId={tollResult.entryId}
                exitId={tollResult.exitId}
                vehicleClassId={tollResult.vehicleClassId}
                hasTransponder={tollResult.hasTransponder}
              />
              {tollResult.result.byTimeSlot.length > 0 && (
                <TimeChart
                  data={tollResult.result.byTimeSlot}
                  currentSlot={tollResult.result.timeSlot.slot}
                  currentDayType={tollResult.result.timeSlot.dayType}
                />
              )}
            </>
          ) : mode === "commute" && commuteResult ? (
            <>
              <CommuteBreakdown
                estimate={commuteResult.estimate}
                rateComparison={commuteResult.rateComparison}
                entryName={commuteResult.entryName}
                exitName={commuteResult.exitName}
                vehicleClassId={commuteResult.vehicleClassId}
                tripType={commuteResult.tripType}
                commuteDays={commuteResult.commuteDays}
                hasTransponder={commuteResult.hasTransponder}
                entryId={commuteResult.entryId}
                exitId={commuteResult.exitId}
                shareParams={commuteResult.shareParams}
              />
              <NearbyComparisonView
                comparison={commuteResult.nearby}
                entryName={commuteResult.entryName}
                exitName={commuteResult.exitName}
                onAlternativeClick={(role, id) => {
                  if (role === "entry") setEntryId(id);
                  else setExitId(id);
                }}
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
                <p className="mt-1 text-xs text-slate-400">
                  {routeError ?? "Pick entry and exit interchanges or click the map"}
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
