"use client";

import { useEffect, useState } from "react";
import { watchRateTransition } from "@/lib/rate-rollover/watch-rate-transition";

export function RateYearRollover({
  serverNow,
  nextTransitionAt,
}: {
  serverNow: number;
  nextTransitionAt: number;
}) {
  const [refreshNeededAt, setRefreshNeededAt] = useState<number>();

  useEffect(
    () => watchRateTransition(serverNow, nextTransitionAt, () => setRefreshNeededAt(nextTransitionAt)),
    [serverNow, nextTransitionAt],
  );

  if (refreshNeededAt !== nextTransitionAt) return null;

  return (
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-4 text-sm text-slate-700 sm:px-6">
      <p role="status">Refresh the page to check for toll rate updates.</p>
      <button type="button" className="font-medium text-blue-700 underline" onClick={() => window.location.reload()}>
        Refresh page
      </button>
    </div>
  );
}
