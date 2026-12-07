---
name: capm-beta-regression
description: "Estimates beta and related regression statistics from aligned, dated asset and benchmark returns supplied by the user."
---

# CAPM Beta Regression

Estimate historical equity beta against a benchmark and explain how much the estimate depends on the sample.

## Inputs and conventions

**Default:** monthly simple total returns in the same currency, aligned by observation period. Use excess returns for both series when a matched risk-free series is available. If unavailable, estimate and label a raw-return market-model beta and omit CAPM alpha. Start with compatible supplied data. Ask at most two material questions, such as which benchmark or dated return series is missing.

Use split- and dividend-adjusted total-return levels when starting from prices. Match returns over the same start and end dates and record dropped observations. Convert a quoted effective annual risk-free rate a to a matching period using (1 + a)^τ − 1, where τ is period length in years on the rate's specified day-count basis. For a discount-basis or nominal quote, convert the quote basis first. Keep beta on its observation-frequency basis. For a cost of equity, use equity (levered) beta for comparable business and capital structure. Label a peer-estimated or adjusted beta separately.

## Formulas

Let Aᵢ and Mᵢ be asset and benchmark simple total returns, fᵢ the same-period risk-free return, and xᵢ = Mᵢ − fᵢ and yᵢ = Aᵢ − fᵢ, all decimals per period. With total-return level L, simple return = Lᵢ/Lᵢ₋₁ − 1. For the raw regression set xᵢ = Mᵢ and yᵢ = Aᵢ. Use n paired observations and sample means x̄ and ȳ.

- Sxx = Σ(xᵢ − x̄)². OLS slope β = Σ[(xᵢ − x̄)(yᵢ − ȳ)]/Sxx, dimensionless. Intercept α = ȳ − β × x̄ is a decimal return per period. Residual eᵢ = yᵢ − α − β × xᵢ has the same units.
- SSE = Σ (eᵢ²), SST = Σ(yᵢ − ȳ)², and R² = 1 − SSE/SST, dimensionless when SST > 0. Under classical independent, homoskedastic residual assumptions, SE(β) = √[SSE/((n − 2)Sxx)] and the 95% interval is β ± t₀.₉₇₅,ₙ₋₂ × SE(β), where t is the Student t quantile with n − 2 degrees of freedom. If using robust or autocorrelation-adjusted errors, label the estimator and selection rule.
- If applying CAPM, kₑ = Rf + β × ERP, where kₑ is annual cost of equity, Rf is the annual risk-free rate and ERP is the annual forward equity risk premium, as decimal rates. The historical regression intercept and realized sample premium do not supply ERP.

## Worked example

Four aligned excess return pairs (benchmark, asset), in percent, are (−2, −3), (−1, 0), (1, 1), and (2, 4). β = 1.5000, α = 0.50% per period, R² = 0.9000, and classical SE(β) = 0.3536. The classical 95% interval is [−0.0212, 3.0212]. The toy sample has a wide interval despite high R².

## Pitfalls

- Regressing price levels, or mixing a price-only index with asset total returns.
- Matching observations by row number instead of matching holding periods and currency.
- Calling the raw-return intercept CAPM alpha.
- Annualizing beta or using annual risk-free percentages directly in a monthly regression.
- Hiding a short sample, benchmark variance close to zero, outliers or stale prices in thinly traded securities.

## Deliver and verify

Show the inputs, benchmark rationale, window, frequency, sample count and exclusions. Provide formulas, then a results table with beta, allowed intercept, R², standard error and interval, and a diagnostic table with dates, paired returns and largest residuals. Report alternate windows or benchmark sensitivity when enough data are available.

1. Confirm matched return periods and Sxx > 0. Require n > 2 for classical regression uncertainty.
2. Cross-check the slope against sample covariance divided by sample benchmark variance.
3. Check fitted values plus residuals reproduce inputs, residuals sum near zero, and R² lies in [0, 1] when defined.
