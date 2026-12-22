"use client";

import type { CommuteEstimate, DayOfWeek, CommuteRateComparison, TripType, VehicleClassId } from "@407-tolls/core";
import { getVehicleClass } from "@407-tolls/core";
import { Card, CardBody } from "../ui/card";
import { ShareButton } from "../ui/share-button";
import { formatCommuteDays } from "@/lib/format";
import { buildCommuteShareUrl } from "@/lib/params";
import { TransponderCallout } from "../ui/transponder-callout";
import { CommuteCostBreakdown } from "./commute-cost-breakdown";
import { CommuteMonthlyPrices } from "./commute-monthly-prices";

export function CommuteBreakdown({
  estimate,
  rateComparison,
  entryName,
  exitName,
  vehicleClassId,
  tripType,
  commuteDays,
  hasTransponder,
  entryId,
  exitId,
  shareParams,
  timing,
  children,
}: {
  estimate: CommuteEstimate;
  rateComparison?: CommuteRateComparison;
  entryName: string;
  exitName: string;
  vehicleClassId: VehicleClassId;
  tripType: TripType;
  commuteDays: DayOfWeek[];
  hasTransponder: boolean;
  entryId: string;
  exitId: string;
  shareParams: {
    goSlot: string;
    returnSlot?: string;
    weekendGoSlot: string;
    weekendReturnSlot?: string;
  };
  timing?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { perMonthCents, transponderSavingsMonthCents } = estimate;
  const dayLabels = formatCommuteDays(commuteDays);
  const vehicleClass = getVehicleClass({ id: vehicleClassId, rateYear: estimate.rateYear });
  const isRoundTrip = tripType === "round_trip";

  const shareUrl = buildCommuteShareUrl({
    entryId,
    exitId,
    vehicleClassId,
    tripType,
    commuteDays,
    hasTransponder,
    ...shareParams,
  });

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-950">Commute estimate</h3>
            <p className="mt-0.5 text-sm text-slate-700">{entryName} to {exitName}</p>
            <p className="mt-0.5 text-xs text-slate-600">
              {vehicleClass.name} · {dayLabels} · {isRoundTrip ? "Round trip" : "One way"}
            </p>
          </div>
          <ShareButton url={shareUrl} />
        </div>

        <CommuteMonthlyPrices
          currentCents={perMonthCents}
          rateYear={estimate.rateYear}
          accountFeeCents={vehicleClassId === "motorcycle" && !hasTransponder ? vehicleClass.monthlyAccountFeeCents : undefined}
          comparison={rateComparison}
          timing={timing}
        />

        {children && <div>{children}</div>}

        <CommuteCostBreakdown estimate={estimate} isRoundTrip={isRoundTrip} />

        {vehicleClass.hasTransponderOption && (
          <TransponderCallout
            vehicleClass={vehicleClass}
            hasTransponder={hasTransponder}
            rateYear={estimate.rateYear}
            monthlyFeesAvoidedCents={transponderSavingsMonthCents}
          />
        )}
      </CardBody>
    </Card>
  );
}
