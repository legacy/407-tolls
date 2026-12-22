import { VEHICLE_CLASS_THRESHOLDS } from "@407-tolls/core";

const weightLabel = `${VEHICLE_CLASS_THRESHOLDS.weightKg.toLocaleString("en-CA")} kg`;
const dimensions = [
  { label: "Length", threshold: VEHICLE_CLASS_THRESHOLDS.lengthMetres },
  { label: "Height", threshold: VEHICLE_CLASS_THRESHOLDS.heightMetres },
] as const;

export function VehicleClassGuide() {
  return (
    <details className="group mt-1">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded text-xs font-medium text-slate-700 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden">
        Which vehicle class?
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 text-slate-500 group-open:rotate-180" fill="none">
          <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-700">
        <table className="w-full text-left">
          <caption className="pb-1.5 text-left text-sm font-semibold text-slate-900">Under {weightLabel}</caption>
          <thead>
            <tr className="border-b border-slate-200 text-slate-900">
              <td className="w-1/4"><span className="sr-only">Dimension</span></td>
              <th scope="col" className="py-1 pr-2 align-top">
                Light <span className="block font-normal text-slate-600">Both limits</span>
              </th>
              <th scope="col" className="py-1 align-top">
                Medium <span className="block font-normal text-slate-600">Either limit</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {dimensions.map(({ label, threshold }) => (
              <tr key={label}>
                <th scope="row" className="py-1.5 pr-2 font-medium text-slate-900">{label}</th>
                <td className="py-1.5 pr-2">Under {threshold} m</td>
                <td className="py-1.5">{threshold} m or more</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1.5">Vans, SUVs and pickups towing a trailer use Medium in this weight range.</p>

        <div className="mt-2 border-t border-slate-200 pt-2">
          <p className="font-medium text-slate-900">Over {weightLabel} (gross or registered)</p>
          <p>Heavy Single-Unit without a trailer. Heavy Multi-Unit for trucks or tractors towing.</p>
        </div>
        <p className="mt-2 border-t border-slate-200 pt-2 text-slate-600">
          For estimates only. If you’re unsure, <a href="https://www.407etr.com/en/support" className="font-medium text-blue-700 underline underline-offset-2">confirm your vehicle class with 407 ETR</a>.
        </p>
      </div>
    </details>
  );
}
