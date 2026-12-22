"use client";

import { useEffect, useRef, useState } from "react";

type CopyFeedback =
  | { url: string; status: "sharing" | "copied" }
  | { url: string; status: "manual"; link: string };

export function ShareButton({ url, compact = true }: { url: string; compact?: boolean }) {
  const [feedback, setFeedback] = useState<CopyFeedback | null>(null);
  const latestShare = useRef(0);
  const current = feedback?.url === url ? feedback : null;
  const copied = current?.status === "copied";
  const sharing = current?.status === "sharing";
  const manualLink = current?.status === "manual" ? current.link : null;
  const recoveryMessage = "Couldn’t copy automatically. Select and copy the link below.";

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setFeedback(null), 2000);
    return () => window.clearTimeout(timeout);
  }, [copied, url]);

  async function shareLink() {
    if (sharing) return;
    const request = ++latestShare.current;
    setFeedback({ url, status: "sharing" });
    const link = new URL(url, window.location.href).href;

    if (navigator.share) {
      try {
        await navigator.share({ url: link });
        if (request === latestShare.current) setFeedback(null);
        return;
      } catch (error) {
        // Browsers use AbortError for dismissal as well as an empty share sheet.
        if (error instanceof DOMException && error.name === "AbortError") {
          if (request === latestShare.current) setFeedback(null);
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(link);
      if (request === latestShare.current) setFeedback({ url, status: "copied" });
    } catch {
      if (request === latestShare.current) setFeedback({ url, status: "manual", link });
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={shareLink}
        aria-busy={sharing}
        aria-disabled={sharing}
        title={copied ? "Link copied" : "Share quote"}
        className={`inline-flex items-center justify-center rounded-lg border border-slate-200 font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          compact ? "gap-1.5 px-3 py-1.5 text-xs text-slate-600" : "min-h-10 gap-2 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm"
        }`}
      >
        {copied ? (
          <svg aria-hidden="true" className="size-4 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.368-2.684 3 3 0 00-5.368 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
        )}
        {copied ? "Copied" : "Share"}
      </button>
      <span role="status" className="sr-only">{copied ? "Link copied." : manualLink ? recoveryMessage : ""}</span>
      {manualLink && (
        <div className="col-span-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs text-slate-700">{recoveryMessage}</p>
          <input
            aria-label="Quote link"
            type="text"
            value={manualLink}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
            className="mt-2 block w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:text-sm"
          />
        </div>
      )}
    </>
  );
}
