import { TOLL_TIME_ZONE, type UpcomingRateChange } from "@407-tolls/core";

const effectiveDateFormat = new Intl.DateTimeFormat("en-CA", {
  month: "long",
  day: "numeric",
  timeZone: TOLL_TIME_ZONE,
});

export function UpcomingRateNotice({ schedule, hasComparison }: {
  schedule: UpcomingRateChange;
  hasComparison: boolean;
}) {
  return (
    <section
      aria-labelledby="rate-update-heading"
      className="mb-4 flex flex-col items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
    >
      <div>
        <h2 id="rate-update-heading" className="font-semibold">
          {schedule.year} toll rates start {effectiveDateFormat.format(schedule.effectiveAt)}
        </h2>
        <p className="mt-1 text-amber-900" aria-live="polite">
          {hasComparison
            ? "Compare both prices in your estimate."
            : "Current rates apply until then."}
        </p>
      </div>
      <a
        href="https://www.407etr.com/en/rates"
        className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded text-sm font-medium underline decoration-amber-500 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-700"
      >
        View published rates and fees <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}
