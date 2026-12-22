"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  CommuteEstimate,
  DayOfWeek,
  NearbyComparison,
  CommuteRateComparison,
  TripType,
  VehicleClassId,
} from "@407-tolls/core";
import { getVehicleClass } from "@407-tolls/core";
import { CommuteBreakdown } from "@/components/results/commute-breakdown";
import { NearbyComparisonView } from "@/components/results/nearby-comparison";
import { TransponderField } from "@/components/form/transponder-field";
import { EditQuoteLink } from "@/components/results/edit-quote-link";
import { buildCommuteEditUrl } from "@/lib/params";

export function CommutePageClient({
  estimate,
  estimateWithout,
  rateComparison,
  rateComparisonWithout,
  timing,
  entryName,
  exitName,
  vehicleClassId,
  tripType,
  commuteDays,
  hasTransponder: initialTransponder,
  shareParams,
  entryId,
  exitId,
  nearby,
}: {
  estimate: CommuteEstimate;
  estimateWithout: CommuteEstimate;
  rateComparison?: CommuteRateComparison;
  rateComparisonWithout?: CommuteRateComparison;
  timing: React.ReactNode;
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
  entryId: string;
  exitId: string;
  nearby: NearbyComparison;
}) {
  const router = useRouter();
  const [hasTransponder, setHasTransponder] = useState(initialTransponder);

  const active = hasTransponder ? estimate : estimateWithout;
  const vehicleClass = getVehicleClass({ id: vehicleClassId, rateYear: active.rateYear });
  const editSettings = { entryId, exitId, vehicleClassId, tripType, commuteDays, hasTransponder, ...shareParams };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="text-xl font-semibold text-slate-900">
          {entryName} to {exitName}
        </h2>
        <EditQuoteLink
          quote="commute"
          href={buildCommuteEditUrl(editSettings)}
        />
      </div>

      <CommuteBreakdown
        estimate={active}
        rateComparison={hasTransponder ? rateComparison : rateComparisonWithout}
        entryName={entryName}
        exitName={exitName}
        vehicleClassId={vehicleClassId}
        tripType={tripType}
        commuteDays={commuteDays}
        hasTransponder={hasTransponder}
        entryId={entryId}
        exitId={exitId}
        shareParams={shareParams}
        timing={timing}
      >
        <TransponderField vehicleClass={vehicleClass} commute checked={hasTransponder} onChange={setHasTransponder} />
      </CommuteBreakdown>

      <NearbyComparisonView
        comparison={nearby}
        entryName={entryName}
        exitName={exitName}
        onAlternativeClick={(role, id) => {
          const entry = role === "entry" ? id : entryId;
          const exit = role === "exit" ? id : exitId;
          router.push(buildCommuteEditUrl({ ...editSettings, entryId: entry, exitId: exit }));
        }}
      />
    </div>
  );
}
