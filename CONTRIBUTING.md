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

`FEATURE_UPCOMING_RATE_NOTICE` controls the homepage announcement for the next configured schedule and the upcoming price panels on trip and commute quotes, including shared pages. Set it to `true` or `false` in `packages/web/.env.local` for local development or in the desired Vercel environment. When omitted, they are enabled. If set, only `true` enables it. Restart the local server or redeploy on Vercel to pick up a change.

The announcement and panels for a configured schedule appear on December 1 of the preceding year, at midnight in the highway’s local time, and disappear when the schedule takes effect. Missing-schedule notices appear independently of this flag.

## Project structure

- `packages/core` — toll calculation engine, rates, zone data
- `packages/web` — Next.js frontend
- `scripts/` — data pipeline for fetching interchange and rate data from the 407 ETR API

## Rate data

See the [annual rate update guide](RATE-UPDATES.md) for the data, holiday calendar, and release checklist.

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
4. Open a pull request against `main` with a clear description of what changed and why

The maintainer reviews pull requests before merging. Keep each pull request focused on one fix or feature.

## Reporting issues

Open a [GitHub issue](https://github.com/legacy/407-tolls/issues). If you're reporting a toll discrepancy, include:

- Entry and exit interchanges
- Vehicle class
- Time of day
- What 407 ETR charged vs what we calculated
