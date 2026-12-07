---
name: market-close-brief
description: "Summarizes a specified market session using dated, attributable sources and separates observed moves from interpretation."
---

# Market Close Brief

Use this skill to prepare an educational summary of a market session, not a trading recommendation.

## Ask first

Ask which market, benchmarks, date, time zone, and currency the user wants covered, plus any sectors or assets to include. Ask whether they prefer a concise or detailed brief. If current web research is unavailable, ask the user to paste the market data and source links they want summarized.

## Steps

1. Confirm the session date, local closing time, exchange or market, and units. Do not assume the user means a particular country or index.
2. When web research is available, use current primary or reputable market sources and record each source's publication or retrieval date and time zone. If a capability is unavailable, use only data the user pasted.
3. Separate official closing values from intraday or after-hours values. Show the prior close, current close, absolute change, and percentage change only when the source provides enough data to calculate them.
4. Summarize notable moves and reported drivers, distinguishing confirmed events from analyst commentary or possible explanations.
5. Include scheduled events or company announcements only when sourced and relevant to the requested session.
6. Disclose missing benchmarks, stale data, conflicting reports, and any calculation performed.

## Output format

Return sections in this order:

- **Session:** market, date, close time, and time zone
- **Benchmark table:** name, prior close, close, change, percentage change, source, and source date
- **Notable moves:** requested sectors or assets, values, and sources
- **Reported drivers:** confirmed facts separated from interpretations
- **What to watch:** dated upcoming events with source links
- **Data limits:** unavailable, delayed, or conflicting information
- **Educational note:** not investment advice

## Quality check

Verify every figure against a dated source, check units and percentage calculations, distinguish closing from intraday data, and label interpretation as such. Market information is educational, not investment advice; users should check numbers against their own sources. Do not predict returns or recommend trades.
