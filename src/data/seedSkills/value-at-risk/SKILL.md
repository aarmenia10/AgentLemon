---
name: value-at-risk
description: "Estimates value at risk from supplied positions or returns using a user-selected method, horizon, confidence level, and documented limitations."
---

# Value at Risk

Use this skill to estimate a loss threshold under an explicit model, not to predict the maximum possible loss.

## Ask first

Ask for positions or portfolio value, dated return or risk-factor data, currency, holding horizon, confidence level, chosen method, and any required treatment of liabilities or nonlinear instruments. Ask for source dates and whether the user wants historical, parametric, or simulation-based VaR. If data is inaccessible, request it.

## Steps

1. Define the loss variable, portfolio scope, horizon, confidence level, and data window.
2. Keep raw positions and returns separate from formulas, scaling assumptions, and distribution choices.
3. Apply only the user-selected method: historical quantile, parametric distribution, or simulation from user-approved inputs.
4. State how returns are scaled to the requested horizon and what assumptions are made about independence, tails, correlations, and rebalancing.
5. Include expected shortfall or backtesting only when sufficient data and user approval are available; disclose sample size and limitations.
6. Explain that VaR is a quantile and does not bound losses beyond that quantile.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Scope:** positions, currency, horizon, confidence, and date
- **Method:** formula, data window, and assumptions
- **Inputs:** sources and transformations
- **VaR result:** value, units, and interpretation
- **Validation:** historical exceedances or other checks when performed
- **Limitations:** data gaps, tail risk, and unmodeled exposures

If no executable file can be produced, provide the formula and state that no estimate was run.

## Quality check

Verify confidence and horizon, return alignment, units, portfolio coverage, and method assumptions. Do not imply VaR is the worst possible loss or guarantee future behavior. This is educational, not investment advice; check all numbers against the user's sources.
