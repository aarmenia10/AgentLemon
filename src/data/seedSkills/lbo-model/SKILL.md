---
name: lbo-model
description: "Builds an educational leveraged buyout model from user-provided transaction, operating, financing, and exit assumptions."
---

# Leveraged Buyout Model

Use this skill to model a hypothetical transaction from explicit user-supplied data and assumptions.

## Ask first

Ask for the target's financial statements, entry valuation and date, proposed debt tranches and terms, fees, forecast horizon, operating assumptions, exit assumptions, currency and units, and source for each value. Ask whether the user wants a spreadsheet or runnable code. If financial data cannot be inspected, ask the user to paste the relevant figures and sources.

## Steps

1. Separate historical inputs, transaction assumptions, financing terms, and formulas. Record the source, date, and units for every material number.
2. Calculate uses and sources, sponsor equity contribution, and transaction fees using only supplied assumptions.
3. Forecast operating cash flow and debt repayment, including interest, mandatory amortization, cash sweep, and any user-specified covenants.
4. Calculate exit enterprise value from the user's exit assumption, bridge to equity proceeds using the debt schedule, and derive sponsor return metrics over the stated horizon.
5. Add checks for sources and uses, debt balances, cash flows, interest calculations, and formula links.
6. Include sensitivity tables for entry price, leverage, operating performance, and exit valuation only when the user supplies defensible ranges.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** transaction, operating, financing, and exit assumptions separated from formulas
- **Sources and uses:** amounts, fees, and sponsor equity
- **Operating forecast:** financial statements or cash-flow bridge
- **Debt schedule:** opening balance, draws, amortization, interest, and closing balance by tranche
- **Returns:** exit bridge, sponsor proceeds, and return measures with dates
- **Sensitivities:** user-approved assumptions and resulting returns
- **Checks and limitations:** tie-outs, missing sources, and unmodeled terms

If a file or code cannot be created, provide formulas and a clearly labeled model specification instead of claiming an executable model.

## Quality check

Reconcile transaction sources and uses, cash flow and debt balances, interest and return formulas, dates, currency, and units. Do not invent financing terms, operating forecasts, or market data. This is educational, not investment advice; the user must check numbers against their own sources.
