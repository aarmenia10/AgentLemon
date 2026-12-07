---
name: economic-calendar-brief
description: "Builds a dated brief of requested economic releases and central-bank events, distinguishing scheduled, expected, and reported data."
---

# Economic Calendar Brief

Use this skill to summarize a specified set of economic events without predicting market outcomes.

## Ask first

Ask which country or region, date range, time zone, indicators, and central-bank events the user wants. Ask whether they want scheduled events only or also reported results. When web research is available, use current dated primary sources; otherwise ask the user to paste calendar data and source links.

## Steps

1. Confirm the date range and time zone; do not assume the user's region.
2. Retrieve official release calendars and central-bank schedules when browsing is available, recording retrieval or publication date. If browsing is unavailable, use only user-provided data.
3. Distinguish scheduled release time, consensus estimate, prior value, and actual result. Include each only when a source supports it.
4. Note revisions, preliminary status, units, seasonal adjustment, and source definitions when relevant.
5. Separate factual event descriptions from possible implications. Do not infer price movements or trading opportunities.
6. Identify cancellations, schedule changes, stale calendars, and unavailable consensus values.

## Output format

Return a table with:

| Date and time zone | Region | Event | Prior | Consensus | Actual or status | Source and date |
| --- | --- | --- | --- | --- | --- | --- |

After the table, add **Key context**, **Unverified or missing data**, and **Educational note: not investment advice**.

## Quality check

Verify event dates and time zones against dated sources, label estimates separately from actuals, preserve units and revision status, and disclose unavailable values. Economic information is educational, not investment advice; users should check numbers against their own sources. Do not predict market direction.
