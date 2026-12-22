import type { TripRateComparison, TollBreakdown, Zone, VehicleClassId } from "@407-tolls/core";
import { getVehicleClass } from "@407-tolls/core";
import { Card, CardHeader, CardBody } from "../ui/card";
import { Badge } from "../ui/badge";
import { ShareButton } from "../ui/share-button";
import { zoneColors } from "@/lib/design/tokens";
import { formatDollars } from "@/lib/format";
import { buildTripShareUrl } from "@/lib/params";
import { TransponderCallout } from "../ui/transponder-callout";
import { UpcomingTripRates } from "./upcoming-rate-comparison";

function DirectionBadge({ direction }: { direction: string }) {
  const isEast = direction === "eastbound";
  return (
    <Badge
      variant="info"
      className={isEast ? "bg-blue-50 text-blue-700" : "bg-violet-50 text-violet-700"}
    >
      {isEast ? "Eastbound →" : "← Westbound"}
    </Badge>
  );
}

function ZoneBadge({ zone }: { zone: Zone }) {
  const c = zoneColors[zone] ?? { bg: "#f1f5f9", text: "#475569" };
  return (
    <Badge variant="zone" style={{ backgroundColor: c.bg, color: c.text }}>
      Z{zone}
    </Badge>
  );
}

export function TollBreakdownView({
  breakdown,
  rateComparison,
  entryId,
  exitId,
  vehicleClassId,
  hasTransponder,
  children,
}: {
  breakdown: TollBreakdown;
  rateComparison?: TripRateComparison;
  entryId: string;
  exitId: string;
  vehicleClassId: VehicleClassId;
  hasTransponder: boolean;
  children?: React.ReactNode;
}) {
  const vehicleClass = getVehicleClass({ id: vehicleClassId, rateYear: breakdown.rateYear });
  const isPeak = breakdown.timeSlot.slot === "7am" || breakdown.timeSlot.slot === "330pm";

  const totalDistanceKm = breakdown.perZone.reduce((sum, z) => sum + z.distanceKm, 0);

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-semibold text-slate-900">Toll Estimate</h2>
              <DirectionBadge direction={breakdown.direction} />
              {isPeak && <Badge variant="warning">Peak</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {vehicleClass.name} · {totalDistanceKm.toFixed(1)} km across {breakdown.perZone.length}{" "}
              {breakdown.perZone.length === 1 ? "zone" : "zones"}
            </p>
          </div>
          <div className="shrink-0">
            <ShareButton
              url={buildTripShareUrl({
                entryId,
                exitId,
                vehicleClassId,
                hasTransponder,
                dayType: breakdown.timeSlot.dayType,
                slot: breakdown.timeSlot.slot,
              })}
            />
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4">
          <p className="text-sm font-medium text-slate-800">
            {rateComparison ? "Current estimate" : "Estimated toll"}
          </p>
          <p className="text-right text-2xl font-bold tracking-tight tabular-nums text-slate-950">
            {formatDollars(breakdown.totalCents)}
          </p>
        </div>
        {rateComparison && <UpcomingTripRates comparison={rateComparison} />}
      </CardHeader>

      {children && <div className="border-b border-slate-100 px-6 py-3">{children}</div>}

      <CardBody className="p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wider text-slate-400">
              <th className="px-2 py-3 pl-4 sm:px-6">Zone</th>
              <th className="px-2 py-3 text-right sm:px-6">Distance</th>
              <th className="px-2 py-3 text-right sm:px-6">Rate</th>
              <th className="px-2 py-3 pr-4 text-right sm:px-6">Cost</th>
            </tr>
          </thead>
          <tbody>
            {breakdown.perZone.map((z, i) => (
              <tr
                key={z.zone}
                className={i < breakdown.perZone.length - 1 ? "border-b border-slate-50" : ""}
              >
                <td className="px-2 py-3 pl-4 sm:px-6">
                  <ZoneBadge zone={z.zone} />
                </td>
                <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums text-slate-600 sm:px-6">
                  {z.distanceKm.toFixed(1)} km
                </td>
                <td className="whitespace-nowrap px-2 py-3 text-right tabular-nums text-slate-500 sm:px-6">
                  {z.rateCentsPerKm.toFixed(2)}&cent;/km
                </td>
                <td className="px-2 py-3 pr-4 text-right tabular-nums font-medium text-slate-900 sm:px-6">
                  {formatDollars(z.costCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-slate-100 px-6 py-3">
          <div className="space-y-1.5">
            <div className="flex justify-between text-sm text-slate-500">
              <span>Toll (distance-based)</span>
              <span className="tabular-nums">{formatDollars(breakdown.tollCents)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-500">
              <span>Trip charge</span>
              <span className="tabular-nums">{formatDollars(breakdown.tripChargeCents)}</span>
            </div>
            {breakdown.cameraChargeCents > 0 && (
              <div className="flex justify-between text-sm text-amber-600">
                <span>Camera charge (no transponder)</span>
                <span className="tabular-nums">{formatDollars(breakdown.cameraChargeCents)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-semibold text-slate-900">
              <span>Estimated total</span>
              <span className="tabular-nums">{formatDollars(breakdown.totalCents)}</span>
            </div>
          </div>

          {vehicleClass.hasTransponderOption && (
            <div className="mt-2">
              <TransponderCallout
                hasTransponder={hasTransponder}
                vehicleClass={vehicleClass}
                rateYear={breakdown.rateYear}
              />
            </div>
          )}

          <p className="mt-2 text-xs text-slate-600">
            We multiply the estimated distance in each zone by its {breakdown.rateYear} rate for your vehicle,
            direction, and entry time on the selected day. We add the zone costs before rounding
            the toll to the nearest cent, then add the trip charge and any camera charge.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}
