# Annual rate update

## 1. Verify the published schedule

- Open the [407 ETR rate charts](https://www.407etr.com/en/rates). Collect the effective date, per-kilometre rates, and fees for motorcycle, light, medium, heavy single-unit, and heavy multiple-unit vehicles.
- Review both directions, every published time window, all 12 zones, and the trip, camera, and monthly account fees. A camera charge of zero can be valid.
- Record the source URL in each year's vehicle file. Keep older schedules intact. If a year's rates have yet to be published, leave that schedule out.

## 2. Update the data and calendar

1. Add the year to [`RateYearSchema`](packages/core/src/types/index.ts).
2. Add the five vehicle files and their index under [`packages/core/src/rates/vehicles/<year>/`](packages/core/src/rates/vehicles/). Use cents per kilometre for rates and integer cents for fees.
3. Register the schedule, its published effective instant, and its weekday windows in [`rate-year.ts`](packages/core/src/rates/rate-year.ts). Confirm the weekend windows and add new slot identifiers to the schema if the published schedule introduces any.
4. Add the actual dates of Ontario's statutory holidays to [`holidays.ts`](packages/core/src/rates/holidays.ts). Verify the [province's statutory holiday list](https://www.ontario.ca/document/your-guide-employment-standards-act-0/public-holidays) and the dates for the target year. Civic Holiday, Easter Monday, and Remembrance Day are outside that provincial list. Confirm any additional 407 ETR holiday-rate dates independently before adding them to the toll calendar. Verify any substitute dates against the operator's pricing policy.
5. Check the calendar totals separately from the commute estimate. Calendar weekdays include all Mondays through Fridays. Statutory holidays may overlap with weekdays or weekends. Holiday-priced commute days depend on the selected travel days and the operator's rate calendar.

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

## 3. Verify and release

- Add a few literal rate and fee samples from the published charts to [the rate tests](packages/core/src/rates/rate-schedule.test.ts) and verify a hand-calculated quote for the new year.
- Run `pnpm turbo lint typecheck test build`. CI validates the committed tables offline.
- Preview before December 1, during December, immediately after the schedule takes effect, and after January 1 with the new data absent. The announcement requires a configured upcoming schedule and an enabled `FEATURE_UPCOMING_RATE_NOTICE` flag. The missing-schedule warning is independent of that flag.
- Check a weekday trip, a weekend or holiday trip, and a round-trip commute. Confirm the quote, rate year, and calendar year agree on the calculator and its shared page. Check the calendar totals below the annual commute estimate.
- Deploy the verified schedule before its effective date. The calculator activates it at the registered instant. If the data is late, it uses the last available schedule and displays the warning.
