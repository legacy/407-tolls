import { NEARBY_RAMP_LIMIT_PER_END, type NearbyComparison, type NearbyAlternative } from "@407-tolls/core";
import { Card, CardBody } from "../ui/card";
import { formatDollars } from "@/lib/format";

const searchScope = `Checks up to ${NEARBY_RAMP_LIMIT_PER_END} nearby entrances and ${NEARBY_RAMP_LIMIT_PER_END} exits, one change at a time.`;

function AlternativeRow({
  alternative,
  currentName,
  onClick,
}: {
  alternative: NearbyAlternative;
  currentName: string;
  onClick?: () => void;
}) {
  const savingsPerMonth = Math.abs(alternative.deltaMonthCents);
  const distanceChange = alternative.deltaDistanceKm;
  const distanceKm = Math.abs(distanceChange).toFixed(1);
  const label = alternative.role === "entry" ? "Enter at" : "Exit at";
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 py-3 text-left ${
        onClick ? "cursor-pointer rounded-lg transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" : ""
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">
          {label} <span className="text-blue-700">{alternative.interchange.name}</span>
        </p>
        <p className="text-xs text-slate-600">
          instead of {currentName}
          {distanceKm !== "0.0" && (
            <span className="ml-1">({distanceKm} km {distanceChange < 0 ? "less" : "more"} on the 407)</span>
          )}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-medium tabular-nums text-emerald-800">
          −{formatDollars(savingsPerMonth)}/mo
        </p>
        <p className="text-xs tabular-nums text-slate-600">
          −{formatDollars(savingsPerMonth * 12)}/yr
        </p>
      </div>
    </Tag>
  );
}

export function NearbyComparisonView({
  comparison,
  entryName,
  exitName,
  onAlternativeClick,
}: {
  comparison: NearbyComparison;
  entryName: string;
  exitName: string;
  onAlternativeClick?: (role: "entry" | "exit", interchangeId: string) => void;
}) {
  if (comparison.alternatives.length === 0) {
    return (
      <Card>
        <CardBody className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
            <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-slate-900">No lower toll at the ramps checked</h3>
            <p className="text-xs text-slate-600">{searchScope}</p>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardBody>
        <div className="mb-1">
          <h3 className="text-sm font-semibold text-slate-900">Could you save more?</h3>
          <p className="text-xs text-slate-600">Nearby ramps with lower tolls</p>
        </div>

        <div className="divide-y divide-slate-100">
          {comparison.alternatives.map((alt) => (
            <AlternativeRow
              key={`${alt.role}-${alt.interchange.id}`}
              alternative={alt}
              currentName={alt.role === "entry" ? entryName : exitName}
              onClick={onAlternativeClick ? () => onAlternativeClick(alt.role, alt.interchange.id) : undefined}
            />
          ))}
        </div>

        <div className="mt-2 space-y-1 text-xs leading-relaxed text-slate-600">
          <p><span className="font-medium text-slate-700">Toll savings only.</span> A different ramp may add driving time on local roads.</p>
          <p>{searchScope}</p>
        </div>
      </CardBody>
    </Card>
  );
}
