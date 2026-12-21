import type { VehicleClass } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";

export function TransponderCallout({
  hasTransponder,
  vehicleClass,
  summary,
}: {
  hasTransponder: boolean;
  vehicleClass: VehicleClass;
  summary?: string;
}) {
  const isGreen = hasTransponder;
  if (!vehicleClass.hasTransponderOption) return null;

  const camera = formatDollars(vehicleClass.cameraChargeCents);
  const account = formatDollars(vehicleClass.monthlyAccountFeeCents);

  return (
    <div className={`rounded-lg border px-3 py-2 text-xs ${
      isGreen
        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
        : "border-amber-200 bg-amber-50 text-amber-700"
    }`}>
      <p>
        {isGreen ? "Your transponder saves you" : "Get a transponder and save"}{" "}
        {summary ?? `${camera}/trip + ${account}/month account fee`}
      </p>
      {summary && (
        <p className="mt-0.5 opacity-75">
          {isGreen
            ? `${camera}/trip camera charge + ${account}/month account fee waived`
            : `Includes ${camera}/trip camera charge + ${account}/month account fee`
          }
        </p>
      )}
    </div>
  );
}
