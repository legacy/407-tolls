import { formatDollars } from "@/lib/format";

export function TripAccountFee({ cents, compact }: { cents: number; compact: boolean }) {
  return (
    <div className={compact ? "mt-2 border-t border-slate-100 pt-2" : "rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3"}>
      <dl className={`flex items-baseline justify-between gap-3 ${compact ? "text-xs" : "text-sm"}`}>
        <dt className={compact ? "font-medium text-slate-600" : "font-semibold text-slate-800"}>
          Separate account fee
        </dt>
        <dd className={compact ? "whitespace-nowrap tabular-nums text-slate-600" : "whitespace-nowrap font-semibold tabular-nums text-slate-900"}>
          {formatDollars(cents)}
          <span className="text-xs font-normal text-slate-600">/mo</span>
        </dd>
      </dl>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Applies in months you travel if your account has no transponder.
      </p>
    </div>
  );
}
