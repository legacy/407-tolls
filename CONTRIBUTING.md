# Contributing

Thanks for your interest in contributing.

## Getting started

```bash
pnpm install
pnpm turbo dev
```

The app runs at `http://localhost:3000`.

## Feature flags

Define release flags in [the server-side flag registry](packages/web/src/lib/feature-flags.ts). Give each flag an explicit default and document its environment variable in `.env.example`. Evaluate flags in server components and pass the resulting boolean to client components when needed.

`FEATURE_UPCOMING_RATE_NOTICE` controls the homepage announcement for the next configured schedule. Set it to `true` or `false` in `packages/web/.env.local` for local development or in the desired Vercel environment. When omitted, the notice is enabled. If set, only `true` enables it. Restart the local server or redeploy on Vercel to pick up a change.

The announcement for a configured schedule opens on December 1 of the preceding year, at midnight in the highway’s local time, and disappears when the schedule takes effect. Missing-schedule notices appear independently of this flag.

## Project structure

- `packages/core` — toll calculation engine, rates, zone data
- `packages/web` — Next.js frontend
- `scripts/` — data pipeline for fetching interchange and rate data from the 407 ETR API

## Rate data

Rate tables and fees live in year-specific folders under `packages/core/src/rates/vehicles/`. Each year contains the five vehicle classes. Keep published tables intact for historical comparison.

To add a schedule, add its year to `RateYearSchema`, create the vehicle tables and fee entries, and register the published effective instant and weekday windows in `packages/core/src/rates/rate-year.ts`. Add the applicable holiday dates in `holidays.ts` and verify the rollover tests. All five tables should cover both directions, every configured weekday and weekend window, and all 12 zones. Use the [official 407 ETR charts](https://www.407etr.com/en/rates) as the source.

The calculator selects the latest effective schedule. If the Toronto calendar year moves ahead of the latest effective schedule, the site keeps that schedule and displays a notice about the older rates.

Zone boundaries in `packages/core/src/zones/zone-boundaries.ts` are derived from the 407 ETR toll calculator API.

## What we need help with

- Rate verification against actual 407 ETR bills
- Distance corrections from real trip data
- Bug reports with screenshots or bill comparisons
- Accessibility improvements

## Submitting changes

1. Fork the repo
2. Create a branch
3. Make your changes
4. Open a PR with a clear description of what changed and why

Keep PRs focused. One fix or feature per PR.

## Reporting issues

Open a [GitHub issue](https://github.com/legacy/407-tolls/issues). If you're reporting a toll discrepancy, include:

- Entry and exit interchanges
- Vehicle class
- Time of day
- What 407 ETR charged vs what we calculated
