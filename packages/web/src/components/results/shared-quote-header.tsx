import { QuoteShareActions } from "../ui/quote-share-actions";
import { EditQuoteLink } from "./edit-quote-link";

export function SharedQuoteHeader({ title, quote, editUrl, shareUrl }: {
  title: string;
  quote: "trip" | "commute";
  editUrl: string;
  shareUrl: string;
}) {
  return (
    <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
      <h2 className="col-span-full min-w-0 text-xl font-semibold text-pretty text-slate-900 sm:col-span-1">
        {title}
      </h2>
      <EditQuoteLink quote={quote} href={editUrl} />
      <QuoteShareActions url={shareUrl} compact={false} />
    </div>
  );
}
