---
name: comparable-companies-analysis
description: "Builds a transparent comparable-company valuation from user-provided company, peer, and dated market data."
---

# Comparable Companies Analysis

Use this skill to compare a company with a carefully justified peer set using consistent metrics.

## Ask first

Ask for the subject company, valuation date, reporting currency and units, candidate peers or peer-selection rules, financial statements, and the valuation metric the user wants to examine. Ask for dated market data and source links or pasted values. If browsing is available and current data is needed, use dated sources; otherwise ask the user to provide the data.

## Steps

1. Define the peer-selection criteria using business model, scale, geography, growth, and available data. Explain exclusions and do not choose peers solely to reach a desired multiple.
2. Record enterprise value or equity value inputs and consistent financial metrics for the same date and reporting period.
3. Calculate only metrics supported by data, such as enterprise value to revenue or EBITDA, or price to earnings. Explain why a metric is unsuitable when its denominator is negative, zero, or unavailable.
4. Summarize the peer distribution using transparent statistics and apply a justified range to the subject company's corresponding metric.
5. Bridge enterprise value to equity value only when cash, debt, and share-count inputs are sourced.
6. Keep raw inputs separate from formulas and include sensitivity to the chosen peer range or subject metric.

## Output format

Deliver a spreadsheet or runnable code when the available capability supports it, with:

- **Peer criteria:** inclusion logic and exclusions
- **Inputs:** subject and peer values with date, unit, and source
- **Formulas:** valuation metrics and enterprise-to-equity bridge
- **Peer distribution:** individual multiples and summary statistics
- **Valuation range:** selected multiple and resulting values
- **Sensitivity and checks:** peer-range effects, units, periods, and denominator checks
- **Limitations:** missing sources, comparability differences, and excluded metrics

If a file or code output cannot be created, provide the formula and table structure and say no executable model was produced.

## Quality check

Check source dates, currencies, units, fiscal periods, peer fit, denominator signs, and bridge arithmetic. Identify outliers and explain treatment rather than silently removing them. This is educational, not investment advice; verify all numbers against the user's sources.
