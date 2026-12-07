---
name: dcf-valuation-model
description: "Builds an educational discounted cash flow model using user-supplied financial data and explicit, reviewable assumptions."
---

# DCF Valuation Model

Use this skill to build a transparent discounted cash flow model from sources the user supplies.

## Ask first

Ask for historical financial statements or free-cash-flow data, forecast horizon, currency and units, valuation date, tax and discount-rate inputs, terminal-value method, and source links or pasted values. Ask whether the user wants a spreadsheet or runnable code. If current data or formulas cannot be accessed, request the relevant values; never fill gaps with invented numbers.

## Steps

1. Identify the valuation date, currency, reporting periods, and source for each historical input.
2. Keep raw inputs and assumptions separate from formulas. Show how unlevered free cash flow is calculated from operating profit, taxes, non-cash charges, capital expenditures, and working-capital investment.
3. Forecast cash flows using user-approved operating assumptions and discount them with the user-supplied discount rate.
4. Calculate terminal value using the requested method. For perpetual growth, verify that the discount rate exceeds the perpetual growth rate and disclose the terminal value's share of total value.
5. Derive enterprise value and, only when supported by user data, equity value using cash, debt, and share-count adjustments.
6. Include sensitivity tables for key assumptions and sanity checks for units, signs, discount factors, and terminal value.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** historical values and assumptions in a separate section
- **Formulas:** forecast cash flows, discounting, terminal value, and value bridge
- **Assumptions:** source, date, unit, and rationale
- **Sensitivity:** changes in value across user-selected drivers
- **Sanity checks:** discount rate versus growth, terminal value share, signs, and units
- **Limitations:** missing data, unverified assumptions, and method choices

If file or code creation is unavailable, return the formulas and input table specification and state that no executable model was created.

## Quality check

Reconcile source values, verify formulas and units, test that terminal growth is below the discount rate, and confirm the sensitivity direction is reasonable for each driver. Label every unverified input. This is educational, not investment advice; the user must check numbers against their own sources and make their own decisions.
