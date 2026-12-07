---
name: capm-beta-regression
description: "Estimates beta and related regression statistics from aligned, dated asset and benchmark returns supplied by the user."
---

# CAPM Beta Regression

Use this skill to estimate a historical beta under a clearly specified sample and return convention.

## Ask first

Ask for the asset and benchmark identifiers, aligned total-return data, date range, observation frequency, currency, risk-free rate if estimating alpha, and source dates. Ask whether the user wants a spreadsheet or runnable code. If current or historical data cannot be accessed, request the time series and source.

## Steps

1. Confirm asset and benchmark return definitions, frequency, date alignment, treatment of dividends and splits, and risk-free-rate convention.
2. Keep input observations and regression formulas separate; show the sample size and excluded dates.
3. Estimate beta using the stated regression and report alpha only when the risk-free rate and model specification support it.
4. Report standard error, confidence interval, R-squared, and residual diagnostics when the tool or data supports them.
5. Check outliers, missing observations, changing exposure, and whether the benchmark is an appropriate proxy.
6. Explain that historical beta is sample-dependent and is not a forecast or causal measure.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** identifiers, return series, dates, frequency, and sources
- **Method:** regression equation, sample, and transformations
- **Results:** beta, alpha if supported, standard error, confidence interval, and R-squared
- **Diagnostics:** residual, outlier, and sample checks
- **Limitations:** benchmark fit, period sensitivity, and data gaps

If executable output cannot be created, provide the regression formula and state that no regression was run.

## Quality check

Verify aligned dates, consistent total returns, risk-free-rate units, sample size, regression formula, and metric interpretation. Do not claim causality or predict returns from beta. This is educational, not investment advice; users should check data against their own sources.
