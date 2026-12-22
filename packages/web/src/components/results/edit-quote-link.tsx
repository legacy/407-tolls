import { ButtonLink } from "../ui/button";

export function EditQuoteLink({
  href,
  quote,
}: {
  href: string;
  quote: "trip" | "commute";
}) {
  return (
    <ButtonLink href={href} className="shrink-0">
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 text-slate-500">
        <path d="m11.9 4.6 3.5 3.5M4 16l.7-3.8L13.3 3.6a1.4 1.4 0 0 1 2 0l1.1 1.1a1.4 1.4 0 0 1 0 2L7.8 15.3 4 16Z" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Edit {quote}
    </ButtonLink>
  );
}
