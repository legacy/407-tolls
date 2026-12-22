const MAX_TIMEOUT_MS = 2 ** 31 - 1;

export function watchRateTransition(
  serverNow: number,
  nextTransitionAt: number,
  onRefreshNeeded: () => void,
) {
  // Start at the server's render time and advance with a monotonic clock.
  const startedAt = performance.now();
  const transitionDelay = nextTransitionAt - serverNow;
  const reloadKey = `407-rate-transition:${nextTransitionAt}`;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let handled = false;

  function checkSchedule() {
    if (handled) return;
    clearTimeout(timer);
    const remaining = transitionDelay - (performance.now() - startedAt);
    if (remaining > 0) {
      timer = setTimeout(checkSchedule, Math.min(remaining, MAX_TIMEOUT_MS));
      return;
    }

    handled = true;
    try {
      if (window.sessionStorage.getItem(reloadKey) === null) {
        window.sessionStorage.setItem(reloadKey, "1");
        window.location.reload();
        return;
      }
    } catch {
      // Without a persisted guard, refreshing automatically could loop.
    }
    onRefreshNeeded();
  }

  checkSchedule();
  window.addEventListener("pageshow", checkSchedule);
  document.addEventListener("visibilitychange", checkSchedule);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("pageshow", checkSchedule);
    document.removeEventListener("visibilitychange", checkSchedule);
  };
}
