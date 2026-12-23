import { formatDollars } from "@/lib/format";
import {
  formatRateChangeRange,
  formatRateEffectiveDate,
  getRateTrend,
  type RateUnit,
} from "@/lib/upcoming-rates";

type UpcomingRate = { nextCents: number; changeCents: number };

const trendStyles = {
  increase: { panel: "border-amber-200 bg-amber-50/60", change: "text-amber-900" },
  decrease: { panel: "border-emerald-200 bg-emerald-50/60", change: "text-emerald-900" },
  mixed: { panel: "border-slate-200 bg-slate-50", change: "text-slate-700" },
};

// A price range needs more room before it fits beside the date.
export const priceLayouts = {
  single: "min-[380px]:flex-row min-[380px]:justify-between min-[380px]:text-right",
  range: "sm:flex-row sm:justify-between sm:text-right",
};

export function UpcomingRatePanel({ effectiveAt, note, changesCents, price, priceLayout = "single", children }: {
  effectiveAt: number;
  note: string;
  changesCents: readonly number[];
  price?: React.ReactNode;
  priceLayout?: keyof typeof priceLayouts;
  children?: React.ReactNode;
}) {
  return (
    <div className={`rounded-xl border px-3 py-3 sm:px-4 ${trendStyles[getRateTrend(changesCents)].panel}`}>
      <div className={`flex flex-col gap-x-4 gap-y-2 ${priceLayouts[priceLayout]}`}>
        <div className="text-left">
          <p className="text-sm leading-6 font-semibold text-slate-900">From {formatRateEffectiveDate(effectiveAt)}</p>
          <p className="mt-0.5 text-xs text-slate-600">{note}</p>
        </div>
        {price}
      </div>
      {children}
    </div>
  );
}

export function UpcomingPrice({ lowest, highest = lowest, unit }: {
  lowest: UpcomingRate;
  highest?: UpcomingRate;
  unit: RateUnit;
}) {
  const trend = getRateTrend([lowest.changeCents, highest.changeCents]);

  return (
    <div className="tabular-nums">
      <p className="text-lg leading-6 font-semibold whitespace-nowrap text-slate-950">
        {formatDollars(lowest.nextCents)}
        {lowest.nextCents !== highest.nextCents && `–${formatDollars(highest.nextCents)}`}
        {unit === "month" && <span className="ml-1 text-sm font-normal text-slate-600">/mo</span>}
      </p>
      <p className={`mt-0.5 text-xs font-medium ${trendStyles[trend].change}`}>
        {formatRateChangeRange(lowest.changeCents, highest.changeCents, unit)}
      </p>
    </div>
  );
}
