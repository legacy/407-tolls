"""Extract calculator data from a saved 407 ETR chart. See RATE-UPDATES.md."""

import argparse
import json
import re
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path


DAY_TYPES = {
    "Weekdays": "weekday",
    "Weekends and Ontario Statutory Holidays": "weekend_or_holiday",
}
ZONE_HEADER = ["", *(f"Zone {zone}" for zone in range(1, 13))]


class RateChart(HTMLParser):
    def __init__(self):
        super().__init__()
        self.directions = []
        self.tables = []
        self.panel = -1
        self.title = ""
        self.heading = ""
        self.capture = None
        self.parts = []
        self.in_style = False
        self.rows = None
        self.row = None

    def handle_starttag(self, tag, attrs):
        role = dict(attrs).get("role")
        if role == "tabpanel":
            self.panel += 1
        if tag == "style":
            self.in_style = True
        elif tag in {"h1", "h2"} or (tag == "button" and role == "tab"):
            self.capture = tag
            self.parts = []
        elif tag == "table":
            self.rows = []
        elif tag == "tr" and self.rows is not None:
            self.row = []
        elif tag in {"td", "th"} and self.row is not None:
            self.capture = tag
            self.parts = []

    def handle_data(self, data):
        if self.capture and not self.in_style:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if tag == "style":
            self.in_style = False
        elif tag == self.capture:
            value = " ".join(" ".join(self.parts).split())
            if tag in {"td", "th"}:
                self.row.append(value)
            elif tag == "button":
                self.directions.append(value.lower())
            elif tag == "h1":
                self.title = value
            else:
                self.heading = value
            self.capture = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None
        elif tag == "table" and self.rows is not None:
            self.tables.append((self.panel, self.heading, self.rows))
            self.rows = None


def window_start(label):
    match = re.fullmatch(r"(1[0-2]|[1-9])(?::([0-5]\d))? ([ap])\.m\.", label)
    if not match:
        raise ValueError(f"Unexpected entry-time label: {label!r}")
    hour, minute, period = match.groups()
    return (int(hour) % 12 + (12 if period == "p" else 0)) * 60 + int(minute or 0)


def per_km_rate(cell):
    match = re.fullmatch(r"(\d+(?:\.\d{1,2})?)¢", re.sub(r"\s+", "", cell))
    if not match:
        raise ValueError(f"Unexpected per-kilometre rate: {cell!r}")
    return float(match[1])


def fee_cents(rows, label, *, allow_na=False):
    matches = [row for row in rows if row and row[0].removeprefix("Transponder ").startswith(label)]
    if len(matches) != 1 or len(matches[0]) not in {2, 3}:
        raise ValueError(f"Expected one {label!r} fee row, found {matches!r}")
    row = matches[0]
    value = row[-1]
    if label == "Trip Toll Charge" and len(row) == 3 and row[1] != value:
        raise ValueError(f"Different trip charges with and without a transponder: {row[1:]!r}")
    if allow_na and value in {"N/A", "Not required for motorcycles."}:
        return 0
    match = re.fullmatch(r"\$(\d+(?:\.\d{2})?)(?: per trip| per month| \(plus applicable taxes\))?", value)
    if not match:
        raise ValueError(f"Unexpected {label!r} amount: {value!r}")
    return int(Decimal(match[1]) * 100)


def extract(chart, source_url):
    if not re.match(r"^\d{4} Rates & Fees for ", chart.title):
        raise ValueError(f"Unexpected chart title: {chart.title!r}")
    if sorted(chart.directions) != ["eastbound", "westbound"] or chart.panel != 1:
        raise ValueError(f"Unexpected direction tabs: {chart.directions!r}")

    rates = {direction: {} for direction in chart.directions}
    fee_rows = []
    for panel, heading, rows in chart.tables:
        if not rows or rows[0][1:2] != ["Zone 1"]:
            fee_rows.extend(rows)
            continue
        if panel < 0:
            raise ValueError("Rate table found outside the direction tabs")
        if rows[0] != ZONE_HEADER or any(len(row) != 13 for row in rows[1:]):
            raise ValueError(f"Expected twelve zones in order: {rows[0]!r}")
        day = DAY_TYPES[heading]
        by_day = rates[chart.directions[panel]]
        if day in by_day:
            raise ValueError(f"Duplicate {day} table in {chart.directions[panel]}")
        starts = [window_start(row[0]) for row in rows[1:]]
        if not starts or starts != sorted(set(starts)):
            raise ValueError(f"Unexpected time windows: {starts!r}")
        by_day[day] = {start: [per_km_rate(cell) for cell in row[1:]] for start, row in zip(starts, rows[1:])}

    if any(set(by_day) != set(DAY_TYPES.values()) for by_day in rates.values()):
        raise ValueError("Missing a weekday or weekend table")

    motorcycle = "Motorcycles" in chart.title
    return {
        "source": source_url,
        "chart": chart.title,
        "rates": rates,
        "fees": {
            "tripChargeCents": fee_cents(fee_rows, "Trip Toll Charge"),
            "cameraChargeCents": fee_cents(fee_rows, "Camera Charge", allow_na=motorcycle),
            "monthlyAccountFeeCents": fee_cents(fee_rows, "Account Fee"),
        },
        "transponderLease": None if motorcycle else {
            "monthlyCents": fee_cents(fee_rows, "Monthly Lease Fee"),
            "annualCents": fee_cents(fee_rows, "Annual Lease Fee"),
        },
    }


def main():
    args_parser = argparse.ArgumentParser(description=__doc__)
    args_parser.add_argument("html", type=Path)
    args_parser.add_argument("source_url")
    args = args_parser.parse_args()

    chart = RateChart()
    chart.feed(args.html.read_text(encoding="utf-8"))
    chart.close()
    fixture = json.dumps(extract(chart, args.source_url), indent=2)
    # Keep each twelve-zone row on one line to make it easier to review.
    print(re.sub(r"\[\s*([\d.,\s]+)\]", lambda row: "[" + " ".join(row[1].split()) + "]", fixture))


if __name__ == "__main__":
    main()
