---
name: value-at-risk
description: "Estimates value at risk from supplied positions or returns using a user-selected method, horizon, confidence level, and documented limitations."
---

# Value at Risk

Measure a modeled loss quantile over a specified holding period. Show the portfolio definition, units, sample and convention used to turn returns into losses.

## Inputs and conventions

**Default:** one trading day, 95% confidence, historical nearest-rank quantile, current positions held fixed, and losses expressed as positive currency amounts. Use aligned simple returns and a dated lookback. State whether a supplied series reflects today's exposures or historical allocations. Use trading sessions for historical market shocks and contract day counts for any pricing accrual. Start with the available return or P&L series. Ask at most two material questions, such as the holding horizon or what nonlinear exposures must be repriced.

For historical horizons longer than one session, construct horizon-matched scenarios, compounding simple returns or summing log returns before converting to simple. Label overlapping windows. For nonlinear portfolios, reprice each position under joint historical or simulated risk-factor changes. A linear approximation may miss option skew, gamma and volatility changes.

## Formulas

- Loss Lⱼ = V₀ − Vⱼ = −PnLⱼ in currency, where V₀ is current modeled portfolio value, Vⱼ is scenario value and PnLⱼ is signed profit or loss (Vⱼ − V₀). For a supplied simple return Rⱼ on positive portfolio value V₀, Lⱼ = −V₀Rⱼ. If the supplied return is log return ℓⱼ, convert Rⱼ = exp(ℓⱼ) − 1. Do not apply this shortcut to returns with an incompatible portfolio value or changing exposure.
- At decimal confidence c in (0,1), historical or simulated VaR = L at sorted rank ceil(cn), with n scenarios and ascending losses. State whether a negative quantile is kept (default) or floored. Interpret it as the stated quantile under the method. Losses can exceed it.
- For a linear portfolio with normally distributed arithmetic P&L increments, VaRₕ = −h × μ + z_c × σ × √h under independent, identically distributed increments. Here μ is mean one-period P&L in currency, σ is its standard deviation in currency, h is the number of equal holding periods, and z_c is the standard normal c-quantile. Do not scale historical VaR with √h by default.
- If requested, empirical expected shortfall averages the worst probability mass 1 − c. Use the largest floor[n(1 − c)] losses and the fractional weight n(1 − c) − floor[n(1 − c)] on the next loss, then divide their weighted sum by n(1 − c). Result is in currency. Include the tail sample count and warn when little tail data supports it.

## Worked example

On a $100,000 portfolio, a −4% scenario gives a $4,000 loss. Ten one-day scenarios sort to losses of −$2,500, −$2,000, −$1,500, −$1,000, −$500, $0, $1,000, $2,000, $3,000 and $4,000. At 80% for illustration, rank 8 gives VaR of $2,000 and average loss in the worst 20% is $3,500. Two of the ten losses strictly exceed VaR. This in-sample count illustrates the ranking convention.

## Pitfalls

- Reversing the sign of P&L or taking the wrong tail or rank.
- Combining simple and log returns or mismatching exposures and quote dates.
- Applying square-root time scaling despite serial dependence, fat tails or nonlinear payoffs.
- Trusting a high confidence estimate from a thin tail sample.
- Backtesting on the same fitted loss series or treating VaR as a cap on losses.

## Deliver and verify

Show scope, holdings or value, holding period, dates, confidence, loss convention, method and formulas. Then provide scenario rows or ranked tail (date or scenario ID, P&L, loss, rank), VaR in currency and percentage of positive portfolio value where applicable, and optional expected shortfall. Report out-of-sample backtesting separately if data support it, with date-matched thresholds and exception count.

1. Verify aggregate scenario P&L, loss signs, currency and horizon match the stated portfolio.
2. Recheck the rank and confirm VaR is nondecreasing in confidence on the same distribution. Check expected shortfall is at least VaR under the stated empirical rule.
3. Check tail sample support and compare out-of-sample exceptions with the expected frequency 1 − c when independently evaluated forecasts are available.
