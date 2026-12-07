---
name: stock-snapshot
description: "Creates a dated, source-linked snapshot of a user-specified listed company without making a buy or sell recommendation."
---

# Stock Snapshot

Use this skill to summarize a listed company and its reported metrics as of a clearly stated date.

## Ask first

Ask for the ticker or company name, listing exchange, valuation date, currency, and topics the user wants included. Ask whether they have preferred filings or sources. If current web research is available, retrieve dated primary filings and market data; otherwise ask the user to paste values and source links. Do not assume a current quote is available.

## Steps

1. Confirm the issuer and listing so similarly named securities are not confused.
2. Record the timestamp and source for market values, and the reporting period and source for financial values.
3. Summarize business description, recent reported results, balance-sheet context, and valuation measures only when source data supports them.
4. Calculate ratios only from compatible, sourced values. Show the formula, units, date, and any annualization or adjustment.
5. Summarize material risks from official disclosures and separate them from interpretation.
6. Disclose stale, missing, delayed, or conflicting figures; do not forecast a price or issue a trade signal.

## Output format

Return:

- **Security:** issuer, ticker, exchange, and currency
- **As-of date:** market-data timestamp and financial reporting period
- **Business overview:** sourced description
- **Market and financial snapshot:** metric, value, units, period, and source
- **Valuation measures:** formula, inputs, calculation date, and limitations
- **Risks and uncertainties:** disclosure source and date
- **Data gaps:** unavailable or stale values
- **Educational note:** not investment advice

## Quality check

Verify the security identity, time stamp every market value, match financial periods and units, show the basis for derived ratios, and check all figures against dated sources. This is educational, not investment advice; users should verify numbers against their own sources. Do not recommend buying or selling.
