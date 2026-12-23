import { formatDollars } from "@/lib/format";
import { formatMonthlyChangeRange, formatRateEffectiveDate } from "./upcoming-rate-summary";

type MonthlyRate = { nextCents: number; changeCents: number };

const tones = {
  increase: { panel: "border-amber-200 bg-amber-50/60", change: "text-amber-900" },
  decrease: { panel: "border-emerald-200 bg-emerald-50/60", change: "text-emerald-900" },
  neutral: { panel: "border-slate-200 bg-slate-50", change: "text-slate-700" },
};

function getTone(lowest: MonthlyRate, highest: MonthlyRate) {
  if (lowest.changeCents > 0) return tones.increase;
  if (highest.changeCents < 0) return tones.decrease;
  return tones.neutral;
}

export function UpcomingCommutePanel({ effectiveAt, lowest, highest = lowest, children }: {
  effectiveAt: number;
  lowest: MonthlyRate;
  highest?: MonthlyRate;
  children?: React.ReactNode;
}) {
  const tone = getTone(lowest, highest);
  const isRange = lowest.nextCents !== highest.nextCents;
  // A price range needs more room before it fits beside the date.
  const layout = isRange
    ? "sm:flex-row sm:justify-between sm:text-right"
    : "min-[380px]:flex-row min-[380px]:justify-between min-[380px]:text-right";

  return (
    <div className={`rounded-xl border px-3 py-3 sm:px-4 ${tone.panel}`}>
      <div className={`flex flex-col gap-x-4 gap-y-2 ${layout}`}>
        <div className="text-left">
          <p className="text-sm leading-6 font-semibold text-slate-900">From {formatRateEffectiveDate(effectiveAt)}</p>
          <p className="mt-0.5 text-xs text-slate-600">Same travel days</p>
        </div>
        <div aria-live="polite" aria-atomic="true" className="tabular-nums">
          <p className="text-lg leading-6 font-semibold whitespace-nowrap text-slate-950">
            {formatDollars(lowest.nextCents)}
            {isRange && `–${formatDollars(highest.nextCents)}`}
            <span className="ml-1 text-sm font-normal text-slate-600">/mo</span>
          </p>
          <p className={`mt-0.5 text-xs font-medium ${tone.change}`}>
            {formatMonthlyChangeRange(lowest.changeCents, highest.changeCents)}
          </p>
        </div>
      </div>
      {children}
    </div>
  );
}
