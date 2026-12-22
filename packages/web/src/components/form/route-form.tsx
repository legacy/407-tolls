"use client";

import { useState, useMemo, useEffect } from "react";
import type {
  TollResponse,
  CommuteEstimate,
  NearbyComparison,
  DayOfWeek,
  Interchange,
  TripRateComparison,
  CommuteRateComparison,
  RateYear,
  TripType,
  UpcomingRateChange,
  VehicleClassId,
} from "@407-tolls/core";
import {
  calculateToll,
  computeAllTimeSlotCosts,
  computeCommuteEstimate,
  computeCommuteRateComparison,
  computeNearbyComparison,
  computeTripRateComparison,
  getVehicleClass,
  getWeekdaySlotLabel,
  getWeekdaySlots,
  WEEKEND_SLOT_LABELS,
  WEEKEND_SLOTS,
} from "@407-tolls/core";
import { Card, CardBody } from "../ui/card";
import { SearchableSelect } from "../ui/searchable-select";
import { RadioGroup } from "../ui/radio-group";
import { VehicleClassSelector } from "./vehicle-class-selector";
import { TripFields } from "./trip-fields";
import { CommuteFields } from "./commute-fields";
import { TransponderField } from "./transponder-field";
import { resolveTripInput } from "@/lib/build-trip-input";
import { resolveCommuteInput } from "@/lib/build-commute-input";
import type { QuoteDraft } from "@/lib/quote-draft/draft";

const WEEKEND_TIME_OPTIONS = WEEKEND_SLOTS.map((slot) => ({
  value: slot,
  label: WEEKEND_SLOT_LABELS[slot],
}));

export interface TripFormResult {
  result: TollResponse;
  rateComparison?: TripRateComparison;
  entryId: string;
  exitId: string;
  vehicleClassId: VehicleClassId;
  hasTransponder: boolean;
}

export interface CommuteFormResult {
  estimate: CommuteEstimate;
  rateComparison?: CommuteRateComparison;
  nearby: NearbyComparison;
  entryId: string;
  exitId: string;
  entryName: string;
  exitName: string;
  vehicleClassId: VehicleClassId;
  tripType: TripType;
  commuteDays: DayOfWeek[];
  hasTransponder: boolean;
  shareParams: {
    goSlot: string;
    returnSlot?: string;
    weekendGoSlot: string;
    weekendReturnSlot?: string;
  };
}

interface RouteFormProps {
  interchanges: Interchange[];
  draft: QuoteDraft;
  onDraftChange: (changes: Partial<QuoteDraft>) => void;
  onSwap: () => void;
  onEntryChange: (id: string) => void;
  onExitChange: (id: string) => void;
  onTollResult: (args: TripFormResult | null, error?: string) => void;
  onCommuteResult: (args: CommuteFormResult | null, error?: string) => void;
  onModeChange: (mode: QuoteDraft["mode"]) => void;
  rateYear: RateYear;
  upcomingRateChange?: UpcomingRateChange;
}

export function RouteForm({
  interchanges,
  draft,
  onDraftChange,
  onSwap,
  onEntryChange,
  onExitChange,
  onTollResult,
  onCommuteResult,
  onModeChange,
  rateYear,
  upcomingRateChange,
}: RouteFormProps) {
  const interchangeOptions = useMemo(
    () =>
      interchanges.map((ic) => ({
        id: ic.id,
        label: ic.name,
        searchText: `${ic.name} zone ${ic.zone}`,
        zone: ic.zone,
        note: ic.note ?? null,
      })),
    [interchanges],
  );

  const renderInterchangeOption = (o: (typeof interchangeOptions)[number]) => (
    <>
      <div className="text-sm font-medium text-slate-900">{o.label}</div>
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <span>Zone {o.zone}</span>
        {o.note && (
          <>
            <span className="h-2.5 w-px bg-slate-200" />
            <span className="text-amber-500">{o.note}</span>
          </>
        )}
      </div>
    </>
  );

  const weekdayTimeOptions = getWeekdaySlots(rateYear).map((slot) => ({
    value: slot,
    label: getWeekdaySlotLabel(slot, rateYear),
  }));
  const {
    entryId, exitId, mode, vehicleClassId, vehicleTransponder, motorcycleAccount,
    dayType, weekdaySlot, weekendSlot, tripType, commuteDays,
    goWeekdaySlot, returnWeekdaySlot, goWeekendSlot, returnWeekendSlot,
  } = draft;
  const isMotorcycle = vehicleClassId === "motorcycle";
  const hasTransponder = isMotorcycle ? mode === "commute" && motorcycleAccount : vehicleTransponder;
  const [error, setError] = useState<string | null>(null);

  const isRoundTrip = tripType === "round_trip";
  const vehicleClass = getVehicleClass({ id: vehicleClassId, rateYear });

  const quote = useMemo(() => {
    if (!entryId || !exitId) return null;

    const options = { vehicleClass: vehicleClassId, transponder: String(hasTransponder) };
    if (mode === "commute") {
      const input = resolveCommuteInput(entryId, exitId, {
        ...options,
        tripType,
        days: commuteDays.join(","),
        departure: goWeekdaySlot,
        return: returnWeekdaySlot,
        weekendDeparture: goWeekendSlot,
        weekendReturn: returnWeekendSlot,
      }, rateYear);
      return { mode, input } as const;
    }
    const input = resolveTripInput(entryId, exitId, {
      ...options,
      day: dayType === "weekday" ? "weekday" : "weekend",
      slot: dayType === "weekday" ? weekdaySlot : weekendSlot,
    }, rateYear);
    return { mode, input } as const;
  }, [
    entryId, exitId, vehicleClassId, hasTransponder, mode, rateYear,
    dayType, weekdaySlot, weekendSlot, tripType, commuteDays,
    goWeekdaySlot, returnWeekdaySlot, goWeekendSlot, returnWeekendSlot,
  ]);

  const routeError = quote && !quote.input.ok ? quote.input.error : null;
  const needsTime = mode === "single"
    ? (dayType === "weekday" ? weekdaySlot : weekendSlot) === ""
    : !goWeekdaySlot || !goWeekendSlot || (isRoundTrip && (!returnWeekdaySlot || !returnWeekendSlot));

  useEffect(() => {
    setError(null);
    if (!quote || !quote.input.ok) {
      const message = quote?.input.error;
      onTollResult(null, message);
      onCommuteResult(null, message);
      return;
    }

    try {
      if (quote.mode === "commute") {
        const { input } = quote;
        const { route, schedule, rateYear } = input;
        const estimate = computeCommuteEstimate(input.commuteInput, rateYear);
        const nearby = computeNearbyComparison({
          entryInterchange: input.entry,
          exitInterchange: input.exit,
          interchanges,
          route,
          estimate,
          schedule,
        });
        onCommuteResult({
          estimate,
          rateComparison: computeCommuteRateComparison(input.commuteInput, estimate, upcomingRateChange),
          nearby,
          entryId: input.entryId,
          exitId: input.exitId,
          entryName: input.entry.name,
          exitName: input.exit.name,
          vehicleClassId: route.vehicleClassId,
          hasTransponder: route.hasTransponder,
          tripType: schedule.tripType,
          commuteDays: schedule.commuteDays,
          shareParams: {
            goSlot: schedule.goTimeSlot.slot,
            weekendGoSlot: schedule.weekendGoTimeSlot.slot,
            ...(schedule.tripType === "round_trip" && {
              returnSlot: schedule.returnTimeSlot.slot,
              weekendReturnSlot: schedule.weekendReturnTimeSlot.slot,
            }),
          },
        });
      } else {
        const { input } = quote;
        const { route, timeSlot, rateYear } = input;
        const tollInput = { ...route, timeSlot };
        const result = calculateToll(tollInput, rateYear);
        const byTimeSlot = computeAllTimeSlotCosts(route, rateYear);
        onTollResult({
          result: { ...result, byTimeSlot },
          rateComparison: computeTripRateComparison(tollInput, result, upcomingRateChange),
          entryId: input.entryId,
          exitId: input.exitId,
          vehicleClassId: route.vehicleClassId,
          hasTransponder: route.hasTransponder,
        });
      }
    } catch (err) {
      onTollResult(null);
      onCommuteResult(null);
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }, [quote, interchanges, onTollResult, onCommuteResult, upcomingRateChange]);

  return (
    <Card>
      <CardBody>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <RadioGroup
              value={mode}
              onChange={(v) => onModeChange(v as QuoteDraft["mode"])}
              options={[
                { value: "single", label: "Trip" },
                { value: "commute", label: "Commute" },
              ]}
            />
            {mode === "commute" && (
              <RadioGroup
                value={tripType}
                onChange={(v) => onDraftChange({ tripType: v as TripType })}
                options={[
                  {
                    value: "round_trip",
                    label: "Return",
                    icon: (
                      <svg className="h-3 w-3" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M1 5.5a.5.5 0 0 1 .5-.5h11.793l-2.147-2.146a.5.5 0 0 1 .708-.708l3 3a.5.5 0 0 1 0 .708l-3 3a.5.5 0 0 1-.708-.708L13.293 6H1.5a.5.5 0 0 1-.5-.5zm14 5a.5.5 0 0 1-.5.5H2.707l2.147 2.146a.5.5 0 0 1-.708.708l-3-3a.5.5 0 0 1 0-.708l3-3a.5.5 0 1 1 .708.708L2.707 10H14.5a.5.5 0 0 1 .5.5z" />
                      </svg>
                    ),
                  },
                  {
                    value: "one_way",
                    label: "One way",
                    icon: (
                      <svg className="h-3 w-3" viewBox="0 0 16 16" fill="currentColor">
                        <path
                          fillRule="evenodd"
                          d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8z"
                        />
                      </svg>
                    ),
                  },
                ]}
              />
            )}
          </div>

          <VehicleClassSelector value={vehicleClassId} onChange={(vehicleClassId) => onDraftChange({ vehicleClassId })} />

          <div className="relative">
            <div className="rounded-xl border border-slate-200">
              <div className="px-3 pb-2 pt-3">
                <span className="mb-1 block text-xs font-medium text-slate-500">Enter at</span>
                <SearchableSelect
                  options={interchangeOptions}
                  value={entryId}
                  onChange={onEntryChange}
                  placeholder="Search interchanges..."
                  renderOption={renderInterchangeOption}
                />
              </div>

              <div className="border-t border-slate-100" />

              <div className="px-3 pb-3 pt-2">
                <span className="mb-1 block text-xs font-medium text-slate-500">Exit at</span>
                <SearchableSelect
                  options={interchangeOptions}
                  value={exitId}
                  onChange={onExitChange}
                  placeholder="Search interchanges..."
                  renderOption={renderInterchangeOption}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onSwap}
              aria-label="Swap entry and exit"
              className="
                absolute right-3 top-1/2 -translate-y-1/2
                flex h-9 w-9 items-center justify-center
                rounded-full border border-slate-200 bg-white
                shadow-sm transition-all duration-150
                hover:border-slate-300 hover:shadow-md
                active:scale-90
              "
            >
              <svg
                className="h-4 w-4 text-slate-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                />
              </svg>
            </button>
          </div>

          {mode === "single" ? (
            <TripFields
              dayType={dayType}
              weekdaySlot={weekdaySlot}
              weekendSlot={weekendSlot}
              weekdayOptions={weekdayTimeOptions}
              weekendOptions={WEEKEND_TIME_OPTIONS}
              onDayTypeChange={(dayType) => onDraftChange({ dayType })}
              onWeekdaySlotChange={(weekdaySlot) => onDraftChange({ weekdaySlot })}
              onWeekendSlotChange={(weekendSlot) => onDraftChange({ weekendSlot })}
            />
          ) : (
            <CommuteFields
              commuteDays={commuteDays}
              isRoundTrip={isRoundTrip}
              goWeekdaySlot={goWeekdaySlot}
              returnWeekdaySlot={returnWeekdaySlot}
              goWeekendSlot={goWeekendSlot}
              returnWeekendSlot={returnWeekendSlot}
              weekdayOptions={weekdayTimeOptions}
              weekendOptions={WEEKEND_TIME_OPTIONS}
              onCommuteDaysChange={(commuteDays) => onDraftChange({ commuteDays })}
              onGoWeekdaySlotChange={(goWeekdaySlot) => onDraftChange({ goWeekdaySlot })}
              onReturnWeekdaySlotChange={(returnWeekdaySlot) => onDraftChange({ returnWeekdaySlot })}
              onGoWeekendSlotChange={(goWeekendSlot) => onDraftChange({ goWeekendSlot })}
              onReturnWeekendSlotChange={(returnWeekendSlot) => onDraftChange({ returnWeekendSlot })}
            />
          )}

          {(vehicleClass.hasTransponderOption || mode === "commute") && (
            <div className="border-t border-slate-100 pt-4">
              <TransponderField
                vehicleClass={vehicleClass}
                commute={mode === "commute"}
                checked={hasTransponder}
                onChange={(checked) => onDraftChange(isMotorcycle ? { motorcycleAccount: checked } : { vehicleTransponder: checked })}
              />
            </div>
          )}

          {routeError && !needsTime && <p className="text-center text-xs text-amber-700">{routeError}</p>}

          {error && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
