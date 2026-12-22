# 407 Tolls

Toll calculator for Highway 407 ETR. Single trips, daily commutes, all five vehicle classes.

Open source under the MIT License and open to contributions.

**Live:** [407tolls.com](https://www.407tolls.com)

## What it does

- Calculate toll for any interchange pair, any time slot
- Estimate daily/weekly/monthly/yearly commute costs with holiday-aware scheduling
- Compare nearby interchanges to find cheaper on-ramps
- Support for motorcycle, light, medium, heavy single, and heavy multi vehicles
- One-way and round trip commute options
- Shareable links with OG previews

## How it works

Rates come from the official 407 ETR rate charts. Distances and zone boundaries are sourced from the 407 ETR toll calculator API. Tolls are calculated using per-zone rates across 12 time slots, both directions, for all vehicle classes.

## Stack

- **Core:** TypeScript toll calculation with Zod schemas, cached breakdowns
- **Web:** Next.js 15 App Router, Tailwind CSS, MapLibre GL
- **Data:** 41 interchanges, 12 zones, rates organized by published schedule
- **Deploy:** Vercel

## Run locally

```bash
pnpm install
pnpm turbo dev
```

Open [localhost:3000](http://localhost:3000).

## Project structure

```
packages/core    Toll calculation, rates, zones
packages/web     Next.js frontend
scripts/         Data pipeline (fetch interchanges, distances, gantries)
```

## Contributing

This project is open source. Bug reports, rate corrections, and feature PRs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## License

The project's original source code and documentation are licensed under the [MIT License](LICENSE). The bundled Inter fonts use the [SIL Open Font License](packages/web/src/lib/og-fonts/OFL.txt). Material from 407 ETR and other third parties is subject to its applicable terms.

## Disclaimer

Not affiliated with 407 ETR. Estimates use published 407 ETR toll rates for the rate year shown. Actual charges may vary.
