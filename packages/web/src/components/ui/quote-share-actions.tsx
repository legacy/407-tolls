"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

type ShareFeedback =
  | { url: string; status: "pending" | "copied" }
  | { url: string; status: "manual"; link: string };

const recoveryMessage = "Couldn’t copy automatically. Select and copy the link below.";
const actionStyle = "min-h-10 items-center justify-center hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 aria-disabled:cursor-wait";

async function tryNativeShare(link: string): Promise<boolean> {
  try {
    await navigator.share({ url: link });
    return true;
  } catch (error) {
    // Dismissing the share menu ends the action without copying.
    return error instanceof DOMException && error.name === "AbortError";
  }
}

export function QuoteShareActions({ url, compact = true }: { url: string; compact?: boolean }) {
  const [feedback, setFeedback] = useState<ShareFeedback | null>(null);
  const requestRef = useRef<{ url: string } | null>(null);
  const urlRef = useRef(url);
  const current = feedback?.url === url ? feedback : null;
  const copied = current?.status === "copied";
  const pending = current?.status === "pending";
  const manualLink = current?.status === "manual" ? current.link : null;

  useLayoutEffect(() => {
    urlRef.current = url;
  }, [url]);

  useEffect(() => {
    if (current?.status !== "copied") return;
    const timeout = window.setTimeout(() => {
      setFeedback((previous) => previous === current ? null : previous);
    }, 4000);
    return () => window.clearTimeout(timeout);
  }, [current]);

  async function handleLinkAction(action: "copy" | "share") {
    if (requestRef.current?.url === url) return;
    const request = { url };
    requestRef.current = request;
    setFeedback({ url, status: "pending" });
    const link = new URL(url, window.location.href).href;

    function finish(result: ShareFeedback | null) {
      if (requestRef.current !== request) return;
      requestRef.current = null;
      setFeedback(urlRef.current === url ? result : null);
    }

    if (action === "share" && typeof navigator.share === "function" && await tryNativeShare(link)) {
      finish(null);
      return;
    }
    if (requestRef.current !== request || urlRef.current !== url) {
      finish(null);
      return;
    }

    try {
      await navigator.clipboard.writeText(link);
      finish({ url, status: "copied" });
    } catch {
      finish({ url, status: "manual", link });
    }
  }

  return (
    <>
      <div
        role="group"
        aria-label="Quote link actions"
        className={`inline-flex w-fit items-stretch rounded-lg border border-slate-200 bg-white font-medium text-slate-700 ${compact ? "text-xs" : "text-sm shadow-sm"}`}
      >
        <button
          type="button"
          onClick={() => handleLinkAction("copy")}
          aria-disabled={pending}
          className={`${actionStyle} inline-grid rounded-l-lg px-2.5 whitespace-nowrap sm:px-3`}
        >
          <span className={`col-start-1 row-start-1 ${copied ? "invisible" : ""}`}>Copy link</span>
          <span className={`col-start-1 row-start-1 text-emerald-700 ${copied ? "" : "invisible"}`}>Copied</span>
        </button>
        <button
          type="button"
          onClick={() => handleLinkAction("share")}
          aria-disabled={pending}
          aria-label="Share quote"
          title="Share quote"
          className={`${actionStyle} inline-flex w-10 rounded-r-lg border-l border-slate-200`}
        >
          <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.368-2.684 3 3 0 00-5.368 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
        </button>
      </div>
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
