import { getRateSchedule, type RateYear, type VehicleClass } from "@407-tolls/core";
import { formatDollars } from "@/lib/format";

export function TransponderCallout({
  hasTransponder,
  vehicleClass,
  rateYear,
  monthlyFeesAvoidedCents,
  tripCameraChargeCents,
}: {
  hasTransponder: boolean;
  vehicleClass: VehicleClass;
  rateYear: RateYear;
  monthlyFeesAvoidedCents?: number;
  tripCameraChargeCents?: number;
}) {
  const { monthlyCents, annualCents } = getRateSchedule(rateYear).transponderLease;
  const fees = [
    { label: "Camera charge", cents: vehicleClass.cameraChargeCents, period: "trip" },
    { label: "Account fee", cents: vehicleClass.monthlyAccountFeeCents, period: "month" },
  ];
  const isCommute = monthlyFeesAvoidedCents !== undefined;
  const title = isCommute
    ? hasTransponder ? "Fees avoided" : "Fees you could avoid"
    : "No-transponder fees";
  const description = isCommute
    ? "Camera charges and account fees"
    : tripCameraChargeCents ? "Camera charge included in this trip" : "No camera charge on this trip";

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70">
      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 rounded-t-xl px-3 py-2 transition-colors hover:bg-slate-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-blue-700">
            <svg className="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5.25 3.75 7.6 5l2.4-1.25L12.4 5l2.35-1.25v12.5L12.4 15 10 16.25 7.6 15l-2.35 1.25V3.75Z" />
              <path d="M8 8.25h4M8 11.5h4" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-snug text-slate-800">{title}</span>
            <span className="mt-0.5 block text-xs leading-snug text-slate-600">
              {description}
            </span>
          </span>
          {monthlyFeesAvoidedCents !== undefined && (
            <span className="shrink-0 text-right text-sm font-medium tabular-nums text-slate-800">
              {formatDollars(monthlyFeesAvoidedCents)}<span className="ml-0.5 text-xs font-normal text-slate-600">/mo</span>
            </span>
          )}
          <svg aria-hidden="true" className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180 motion-reduce:transition-none" viewBox="0 0 20 20" fill="none">
            <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </summary>
        <div className="border-t border-slate-200 bg-white px-3.5 py-3">
          <dl aria-label="Fees without a transponder" className="space-y-1.5 text-sm">
            {fees.map(({ label, cents, period }) => (
              <div key={label} className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-700">{label}</dt>
                <dd className="shrink-0 text-right font-medium tabular-nums text-slate-900">
                  {formatDollars(cents)}<span className="ml-0.5 text-xs font-normal text-slate-600">/{period}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </details>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-t border-slate-200 px-3.5 py-2 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Lease billed separately</span>
        <span className="tabular-nums">{formatDollars(monthlyCents)}/mo or {formatDollars(annualCents)}/yr, plus tax</span>
      </p>
    </div>
  );
}
