"use client";

import { useState } from "react";
import type { TripRateComparison, TollResponse, VehicleClassId } from "@407-tolls/core";
import { getVehicleClass } from "@407-tolls/core";
import { TollBreakdownView } from "@/components/results/toll-breakdown";
import { TimeChart } from "@/components/results/time-chart";
import { TransponderField } from "@/components/form/transponder-field";
import { SharedQuoteHeader } from "@/components/results/shared-quote-header";
import { buildTripEditUrl, buildTripShareUrl } from "@/lib/params";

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
  const settings = {
    entryId, exitId, vehicleClassId, hasTransponder,
    dayType: active.timeSlot.dayType, slot: active.timeSlot.slot,
  };

  return (
    <div className="space-y-4">
      <SharedQuoteHeader
        title={`${entryName} to ${exitName}`}
        quote="trip"
        editUrl={buildTripEditUrl(settings)}
        shareUrl={buildTripShareUrl(settings)}
      />

      <TollBreakdownView
        breakdown={active}
        rateComparison={hasTransponder ? rateComparison : rateComparisonWithout}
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

      <TimeChart data={active.byTimeSlot} selected={active.timeSlot} />
    </div>
  );
}
