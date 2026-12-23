# Annual rate update

## How the yearly change works

Each year's rates must be added to the code and deployed. Aim to release them before December 1 of the preceding year. All times below are Toronto time.

| When | New schedule deployed | New schedule missing |
| --- | --- | --- |
| December 1 | The homepage notice appears. Trip and commute quotes, including shared pages, show a "From Jan 1" price panel. | Nothing appears. |
| January 1 | Quotes switch to the new rates. The notice and panels disappear. | Quotes keep the last available rates. Every page shows a warning that the new rates aren't loaded, with a link to the official rates. |

These dates need no further deploy or design change. `FEATURE_UPCOMING_RATE_NOTICE` turns off the December notice and panels. It doesn't affect the January switch or the missing-rates warning.

This timing assumes the new rates start on January 1. If 407 ETR publishes another start date, review the December 1 notice date in [`rate-year.ts`](packages/core/src/rates/rate-year.ts) and the New Year check in [`rate-schedule.test.ts`](packages/core/src/rates/rate-schedule.test.ts).

## 1. Verify the published schedule

- Open the [407 ETR rate charts](https://www.407etr.com/en/rates). Collect the effective date, per-kilometre rates, and fees for motorcycle, light, medium, heavy single-unit, and heavy multiple-unit vehicles.
- Review both directions, every published time window, all 12 zones, and the trip, camera, and monthly account fees. A camera charge of zero can be valid.
- Check whether the published vehicle size, weight, and trailer definitions changed. Update the [vehicle descriptions](packages/core/src/rates/vehicle-registry.ts) used by the calculator’s class guide if needed.
- Verify the first transponder’s monthly and annual lease prices before tax across the published vehicle classes. The app displays one base lease per rate year. If the operator publishes different base prices by class, update the schedule model and the display together.
- Record the source URL in each year's vehicle file. Keep older schedules intact. If a year's rates have yet to be published, leave that schedule out.

### Capture the published charts

Save the original HTML for each of the five official charts. From the repository root, run the extractor with the saved page and its official URL. For example, for the 2027 light chart:

```sh
python3 scripts/extract-rate-chart.py /path/to/chart.html \
  https://www.407etr.com/en/2027-rates-and-fees-for-light-vehicles \
  > /tmp/2027-light.json
```

Review the extracted year, directions, weekday and weekend sections, time windows, and fees against the official page. The fixture lists window starts as minutes after midnight and rates in Zone 1–12 order, in cents per kilometre. Fee amounts are in integer cents. Copy the reviewed file to [`packages/core/src/rates/fixtures/`](packages/core/src/rates/fixtures/) using the `<year>-<vehicle class ID>.json` filename. Keep the source fixtures independent of the calculator’s rate tables. An unexpected chart format needs review before the fixture is accepted.

Run `pnpm --filter @407-tolls/core test src/rates/published-rate-charts.test.ts` to compare every modelled rate, time window and fee offline. Investigate any mismatch against the official chart. If a source URL has moved on to another rate year, retain the existing reviewed fixture and record the original source.

## 2. Update the data and calendar

1. Add the year to [`RateYearSchema`](packages/core/src/types/index.ts).
2. Add the five vehicle files and their index under [`packages/core/src/rates/vehicles/<year>/`](packages/core/src/rates/vehicles/). Use cents per kilometre for rates and integer cents for fees.
3. Register the schedule, its published effective instant, its weekday windows, and the monthly and annual `transponderLease` amounts in integer cents in [`rate-year.ts`](packages/core/src/rates/rate-year.ts). Use the offset in effect in Toronto at activation. Check new slot identifiers against the [slot schema](packages/core/src/types/index.ts) and the labels shown in the app. Weekend and holiday boundaries are currently [shared across years](packages/core/src/rates/time-slots.ts). If those boundaries change, retain the old boundaries for older schedules.
4. Add the actual dates of Ontario's statutory holidays to [`holidays.ts`](packages/core/src/rates/holidays.ts). Verify the [province's statutory holiday list](https://www.ontario.ca/document/your-guide-employment-standards-act-0/public-holidays) and the dates for the target year. Civic Holiday, Easter Monday, and Remembrance Day are outside that provincial list. Confirm any additional 407 ETR holiday-rate dates independently before adding them to the toll calendar. Verify any substitute dates against the operator's pricing policy.
5. Check the calendar totals separately from the commute estimate. Calendar weekdays include all Mondays through Fridays. Statutory holidays may overlap with weekdays or weekends. Holiday-priced commute days depend on the selected travel days and the operator's rate calendar.

6. Move the unsupported-year examples in [`og.test.ts`](packages/web/src/lib/og.test.ts) and [`quote-api/rate-year.test.ts`](packages/web/src/lib/quote-api/rate-year.test.ts) to a year that still has no schedule. They currently use 2028, so they fail once 2028 is added.

### 2028 reference

2028 has **260 weekdays**, **106 weekend days**, and **9 Ontario statutory holidays**. **7** statutory holidays fall on weekdays. New Year's Day and Canada Day fall on Saturday.

| Date | Statutory holiday |
| --- | --- |
| January 1 | New Year's Day |
| February 21 | Family Day |
| April 14 | Good Friday |
| May 22 | Victoria Day |
| July 1 | Canada Day |
| September 4 | Labour Day |
| October 9 | Thanksgiving |
| December 25 | Christmas Day |
| December 26 | Boxing Day |

[2028 Ontario holiday dates](https://canada-holidays.ca/provinces/ON/2028)

## 3. Verify the calculator and rollover

- Verify a hand-calculated quote for the new year. Run `pnpm turbo lint typecheck test build`. CI checks the complete rate tables against the reviewed fixtures offline.
- With `FEATURE_UPCOMING_RATE_NOTICE` enabled, check the local app just before and just after midnight Toronto time on December 1. The notice and comparison appear when the upcoming schedule is loaded. The current estimate still uses the active rates. If a weekday window splits, check each new trip price and its change, then check that the commute range narrows as departure and return windows are selected. The December commute comparison prices the same travel days at the upcoming rates. The January estimate uses the new year's calendar, so its total can differ from the December panel. For example, 2028 has 53 Saturdays and 2027 has 52.
- On the calculator, confirm the December notice points to a comparison only while the current estimate shows one. Check an incomplete route, a valid route, and the page immediately after activation, when the notice disappears.
- Keep a calculator draft open across the December notice and the activation instant. Check that each transition refreshes once and restores the draft, even with the device clock set incorrectly. Repeat with session storage unavailable and confirm the page prompts for a manual refresh. After activation, make sure the estimate uses the new rates and the restored time selections are valid for the new schedule.
- Preview January 1 with the new schedule absent. Confirm the missing-rates warning appears with the notice flag disabled and that estimates use the last available schedule. The commute calculation currently counts travel days for the schedule used to price the quote.
- Compare a weekday trip, a weekend or holiday trip, and a round-trip commute on the calculator and their shared pages. Confirm that the displayed rate year, priced windows, amounts, and commute day counts agree with the quote. Repeat a commute in a browser timezone outside Toronto and confirm the same day counts and amounts.
- In the trip’s entry-time comparison, check that the savings equal the selected estimate minus the cheaper window at the same rate year and day type. Confirm the alternate window label matches the schedule.
- After activation, toggle the transponder on and off for a trip and a commute. Verify the camera and account fees, the commute fees avoided, and the new monthly and annual lease prices. The lease is displayed separately, plus tax, and is excluded from the estimate and the fees-avoided figure. Include a vehicle class with a zero camera charge.

## 4. Verify quote endpoints and social previews

- Check `GET /api/toll`, `GET /api/commute`, `GET /api/og/trip`, and `GET /api/og/commute` with the previous year and the new year as `rateYear` query values. An explicit published year uses that schedule on either side of activation. An omitted year uses the active schedule when the server generates the response. Use a fresh request to verify that switch and check that an unsupported year returns HTTP 400.
- Successful responses use the [same cache policy](packages/web/src/lib/cache.ts) with or without a year in the URL. `public, max-age=3600, stale-while-revalidate=86400` makes the response fresh for an hour and permits up to another 24 hours of stale reuse while revalidating. A cached URL without a year can therefore still show the previous rates after activation.
- Open a shared trip link and a shared commute link before and after activation. Each link keeps the quote inputs and prices them with the active schedule. Check that the page metadata points to a social image URL with the displayed `rateYear`, that the image shows the matching year and amount, and that the old image URL still shows the old quote. Social platforms can keep a copy of a preview they already fetched.

## 5. Release

- Deploy the verified schedule before December 1 so the notice and price panels appear on time. A later deploy still works, and they appear as soon as it is live. The app activates the schedule at the registered instant. After activation, spot-check a live quote and the year in its social preview metadata.
- Update this checklist when a change affects rate data, rollover, quote pricing, or how the rate year is displayed.
