"use client";

import { useMemo } from "react";
import type {
  Interchange,
  RateYear,
  TripType,
} from "@407-tolls/core";
import {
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
import { getDraftTransponder, type QuoteDraft } from "@/lib/quote-draft/draft";
import type { RampIssue } from "@/lib/quote-input-failure";
import { findReplacementRamp } from "@/lib/ramp-recovery";

const WEEKEND_TIME_OPTIONS = WEEKEND_SLOTS.map((slot) => ({
  value: slot,
  label: WEEKEND_SLOT_LABELS[slot],
}));

interface RouteFormProps {
  interchanges: Interchange[];
  draft: QuoteDraft;
  onDraftChange: (changes: Partial<QuoteDraft>) => void;
  onSwap: () => void;
  onEntryChange: (id: string) => void;
  onExitChange: (id: string) => void;
  onModeChange: (mode: QuoteDraft["mode"]) => void;
  onChooseOnMap?: () => void;
  rateYear: RateYear;
  routeError?: string;
  rampIssue?: RampIssue;
  calculationError?: string;
}

export function RouteForm({
  interchanges,
  draft,
  onDraftChange,
  onSwap,
  onEntryChange,
  onExitChange,
  onModeChange,
  onChooseOnMap,
  rateYear,
  routeError,
  rampIssue,
  calculationError,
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

  const renderInterchangeOption = (o: (typeof interchangeOptions)[number], suggested: boolean) => (
    <>
      <div className="text-sm font-medium text-slate-900">{o.label}</div>
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <span>{suggested ? "Suggested for this route" : `Zone ${o.zone}`}</span>
        {!suggested && o.note && (
          <>
            <span className="h-2.5 w-px bg-slate-200" />
            <span className="text-amber-800">{o.note}</span>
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
    entryId, exitId, mode, vehicleClassId,
    dayType, weekdaySlot, weekendSlot, tripType, commuteDays,
    goWeekdaySlot, returnWeekdaySlot, goWeekendSlot, returnWeekendSlot,
  } = draft;
  const isMotorcycle = vehicleClassId === "motorcycle";
  const hasTransponder = getDraftTransponder(draft);

  const isRoundTrip = tripType === "round_trip";
  const vehicleClass = getVehicleClass({ id: vehicleClassId, rateYear });
  const replacement = rampIssue && findReplacementRamp(entryId, exitId, rampIssue, mode === "commute" ? tripType : undefined);
  const rampFields = [
    { field: "entry", label: "Enter at", value: entryId, onChange: onEntryChange },
    { field: "exit", label: "Exit at", value: exitId, onChange: onExitChange },
  ] as const;

  const needsTime = mode === "single"
    ? (dayType === "weekday" ? weekdaySlot : weekendSlot) === ""
    : !goWeekdaySlot || !goWeekendSlot || (isRoundTrip && (!returnWeekdaySlot || !returnWeekendSlot));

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

          <div className={`grid ${onChooseOnMap ? "gap-1 lg:gap-5" : "gap-5"}`}>
            <VehicleClassSelector value={vehicleClassId} onChange={(vehicleClassId) => onDraftChange({ vehicleClassId })} />
            <div role="group" aria-label="Route">
              {onChooseOnMap && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 px-1 lg:hidden">
                  <span className="text-sm font-semibold text-slate-900" aria-hidden="true">Route</span>
                  <button
                    type="button"
                    className="inline-flex min-h-11 cursor-pointer items-center rounded text-sm font-medium text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    onClick={onChooseOnMap}
                  >
                    Choose on map
                  </button>
                </div>
              )}
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {rampFields.map(({ field, label, value, onChange }) => {
                  const invalid = rampIssue?.field === field;
                  return (
                    <div key={field} className="relative px-3 pb-2 pt-3 last:pb-3 last:pt-2">
                      <span className="mb-1 block text-xs font-medium text-slate-500">{label}</span>
                      <SearchableSelect
                        options={interchangeOptions}
                        value={value}
                        onChange={onChange}
                        placeholder="Search interchanges..."
                        label={label}
                        error={invalid ? `No ${rampIssue.direction} ${field === "entry" ? "entrance" : "exit"}.` : undefined}
                        suggestedId={invalid ? replacement?.id : undefined}
                        renderOption={renderInterchangeOption}
                      />
                      {field === "entry" && (
                        <button
                          type="button"
                          onClick={onSwap}
                          aria-label="Swap entry and exit"
                          className="absolute right-3 top-full z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition-all duration-150 hover:border-slate-300 hover:shadow-md active:scale-90"
                        >
                          <svg aria-hidden="true" className="size-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                          </svg>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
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

          {routeError && !rampIssue && !needsTime && <p className="text-center text-xs text-amber-700">{routeError}</p>}

          {calculationError && (
            <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{calculationError}</div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
