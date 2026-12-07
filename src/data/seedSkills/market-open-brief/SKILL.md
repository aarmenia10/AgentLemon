---
name: market-open-brief
description: "Prepares a dated opening-market overview from current sources or user-provided data without making trading recommendations."
---

# Market Open Brief

Use this skill to summarize relevant information before a specified market session begins.

## Ask first

Ask which market and time zone, session date, benchmarks, assets, and event types the user wants included. Ask how concise the brief should be. If current web research is not available, ask the user to paste the data and source links they want covered.

## Steps

1. Confirm the requested session and local open time; do not assume a country, exchange, or benchmark.
2. When web research is available, gather dated sources for prior closes, current pre-market indicators if available, relevant overnight events, and scheduled economic or company events. Record publication time and time zone.
3. If web research is unavailable, use only data the user provided and say which information is missing.
4. Keep observed values separate from forecasts, analyst expectations, and interpretation. Label pre-market figures as indicative and time-stamped.
5. State how any change or percentage was calculated and do not infer a market direction from one indicator.
6. Include upcoming events only with a date, time zone, source, and clear note when the schedule may change.

## Output format

Return:

- **Session ahead:** market, date, opening time, and time zone
- **Prior close:** requested benchmarks, values, changes, sources, and dates
- **Pre-market snapshot:** time-stamped values when available, otherwise state unavailable
- **Overnight developments:** sourced facts and their relevance
- **Scheduled events:** event, local time, source, and uncertainty
- **Unknowns and data limits:** missing, delayed, or unverified information
- **Educational note:** not investment advice

## Quality check

Confirm all figures and events have dated sources, distinguish prior closes from indicative pre-market data, verify units and arithmetic, and disclose missing data. Market information is educational, not investment advice; users should check numbers against their own sources. Do not forecast returns or recommend trades.
