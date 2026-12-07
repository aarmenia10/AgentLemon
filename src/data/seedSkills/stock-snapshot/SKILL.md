---
name: stock-snapshot
description: "Creates a dated, source-linked snapshot of a user-specified listed company without making a buy or sell recommendation."
---

# Stock Snapshot

Summarize a listed company's business, recent reported performance, market valuation and disclosed risks at a stated time.

## Default and source rules

**Default:** primary listing when the issuer is unambiguous, latest verified regular-session close, reporting currency for financials, latest available reported period and trailing 12 months (LTM) when supportable. Start when the security is clear. Ask at most two material questions, such as listing or share class when ticker resolution would change the answer.

Current data must come from the user or a browsing tool you actually have. Prefer exchange or dated market data for prices and issuer filings for financials and share counts. Give the date and source of every figure, including the input dates for calculated ratios. Never invent or estimate a price, rate or headline. If there are no current data, say so and ask for the ticker or exchange as needed and a dated quote and financial source. Label missing, delayed, stale or incompatible inputs.

## Build the snapshot

1. Verify ticker, exchange, security class, trading currency and any depositary receipt ratio. A cross-listed receipt may represent multiple or fractional ordinary shares. State the quote timestamp and dates for the most recent financials and share count. Use a fiscal period published by the as-of date.
2. Describe how the company earns revenue, its most material segments, and results versus a comparable prior period. Include revenue, operating margin, diluted EPS and cash flow where available, with accounting and currency basis. Identify material cash, debt, and maturities or liquidity constraints using the latest supported filings. Explain an unusual change in terms grounded in company disclosures.
3. Calculate only supported multiples. Market cap = price × outstanding shares on a compatible basis. For multiple share classes, value each class or disclose any approximation used to combine them. EV = market cap + debt + preferred and minority claims − excess cash, using a stated cash/lease/claims convention. Report trailing P/E only with positive, comparable trailing earnings and adequate share/receipt alignment. Match EV/EBITDA to the same operations and lease treatment. Label any forward measure with forecast period, source and date separately. Convert quote and financial currency on a dated, disclosed basis when needed.
4. Show recent material events and distinguish verified facts from implications. Name company-specific risks from dated disclosures and confirmed upcoming events that could affect the next reported period. Avoid buy/sell calls or price forecasts.

## Deliver

Provide a security and as-of header, brief business summary, and table with metric, value, unit, fiscal period or timestamp, and source. Add a valuation table with method, inputs, basis and result, then material developments, risks and watch points. Check quote identity and session, period alignment, currency, comparable share basis and marked invalid ratios.
