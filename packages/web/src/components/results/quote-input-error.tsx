import { ButtonLink } from "../ui/button";
import { Card, CardBody } from "../ui/card";

export function QuoteInputError({ message, href }: { message: string; href: string }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <Card>
        <CardBody className="flex items-start gap-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
              <path d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">Update this estimate</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">{message}</p>
            <ButtonLink className="mt-4" variant="primary" href={href}>
              Open calculator <span aria-hidden="true">→</span>
            </ButtonLink>
          </div>
        </CardBody>
      </Card>
    </main>
  );
}
