"use client";

import { useState } from "react";
import type { TripRateComparison, TollResponse, VehicleClassId } from "@407-tolls/core";
import { getVehicleClass } from "@407-tolls/core";
import { TollBreakdownView } from "@/components/results/toll-breakdown";
import { TimeChart } from "@/components/results/time-chart";
import { TransponderField } from "@/components/form/transponder-field";
import { EditQuoteLink } from "@/components/results/edit-quote-link";
import { buildTripEditUrl } from "@/lib/params";

export function TripPageClient({
  breakdown,
  breakdownWithout,
  rateComparison,
  rateComparisonWithout,
  timing,
  entryName,
  exitName,
  entryId,
  exitId,
  vehicleClassId,
  hasTransponder: initialTransponder,
}: {
  breakdown: TollResponse;
  breakdownWithout: TollResponse;
  rateComparison?: TripRateComparison;
  rateComparisonWithout?: TripRateComparison;
  timing: React.ReactNode;
  entryName: string;
  exitName: string;
  entryId: string;
  exitId: string;
  vehicleClassId: VehicleClassId;
  hasTransponder: boolean;
}) {
  const [hasTransponder, setHasTransponder] = useState(initialTransponder);

  const active = hasTransponder ? breakdown : breakdownWithout;
  const vehicleClass = getVehicleClass({ id: vehicleClassId, rateYear: active.rateYear });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          {entryName} to {exitName}
        </h2>
        <EditQuoteLink
          quote="trip"
          href={buildTripEditUrl({
            entryId, exitId, vehicleClassId, hasTransponder,
            dayType: active.timeSlot.dayType, slot: active.timeSlot.slot,
          })}
        />
      </div>

      <TollBreakdownView
        breakdown={active}
        rateComparison={hasTransponder ? rateComparison : rateComparisonWithout}
        entryId={entryId}
        exitId={exitId}
        vehicleClassId={vehicleClassId}
        hasTransponder={hasTransponder}
        accountFeePlacement="breakdown"
        timing={timing}
      >
        {vehicleClass.hasTransponderOption && (
          <TransponderField
            vehicleClass={vehicleClass}
            checked={hasTransponder}
            onChange={setHasTransponder}
          />
        )}
      </TollBreakdownView>

      {active.byTimeSlot.length > 0 && (
        <TimeChart
          data={active.byTimeSlot}
          currentSlot={active.timeSlot.slot}
          currentDayType={active.timeSlot.dayType}
        />
      )}
    </div>
  );
}
