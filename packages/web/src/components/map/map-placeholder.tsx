import { useEffect, useState } from "react";

export function MapPlaceholder({ loading }: { loading: boolean }) {
  const [message, setMessage] = useState<"none" | "loading" | "delayed">("none");

  useEffect(() => {
    if (!loading) return;
    const showLoading = window.setTimeout(() => setMessage("loading"), 250);
    const showHint = window.setTimeout(() => setMessage("delayed"), 3000);
    return () => {
      window.clearTimeout(showLoading);
      window.clearTimeout(showHint);
    };
  }, [loading]);

  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-slate-50 px-4 text-center text-sm text-slate-600">
      <div role="status">
        {message !== "none" && (
          <div className="flex items-center justify-center gap-2">
            <span aria-hidden="true" className="size-4 rounded-full border-2 border-slate-300 border-t-slate-600 motion-safe:animate-spin" />
            <span>Loading map…</span>
          </div>
        )}
        {message === "delayed" && <p className="mt-1">You can still get a toll estimate in the calculator.</p>}
      </div>
    </div>
  );
}
