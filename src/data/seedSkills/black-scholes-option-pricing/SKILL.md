---
name: black-scholes-option-pricing
description: "Calculates a European option value and sensitivities from user-supplied inputs, stating assumptions and model limitations."
---

# Black-Scholes Option Pricing

Value a vanilla European option using the Black–Scholes–Merton model for spot with a continuous dividend yield.

## Inputs and conventions

**Default:** ACT/365 fixed calendar time, continuous annual risk-free rate and dividend yield, and price per underlying unit. Use q = 0 only if a no-dividend assumption is appropriate and label it. With enough inputs, compute immediately. Ask at most two material questions, such as contract exercise style or missing volatility.

Use dated implied volatility for the relevant expiry and strike if the task is market calibration, or explicitly labeled annualized historical volatility for a historical-volatility scenario. Historical daily log-return standard deviation is multiplied by the square root of the sampled trading days per year, commonly 252 for daily U.S. equities. Enter volatility as a decimal. Convert a maturity-matched effective annual risk-free rate a to r = ln(1 + a). Treat a discrete dividend schedule as a different modeling assumption, especially when a large payment is near expiry.

## Formulas

S is spot and K is strike in currency per underlying unit. T is remaining years, r is the continuous annual risk-free rate, q is the continuous annual dividend yield, and σ is annualized volatility, all rates in decimals. N is the standard normal cumulative distribution and φ its density.

- d₁ = [ln(S/K) + (r − q + σ²/2)T]/(σ√T), and d₂ = d₁ − σ√T. Both are dimensionless.
- Define A = S exp(−qT) and B = K exp(−rT), both in currency per underlying unit. Call C = A N(d₁) − B N(d₂). Put P = B N(−d₂) − A N(−d₁).
- Call delta = exp(−qT)N(d₁), and put delta = exp(−qT)[N(d₁) − 1], in option currency per unit change in spot currency. Gamma for either = exp(−qT)φ(d₁)/(S × σ × √T), in inverse spot currency. Vega per one volatility percentage point = 0.01 A φ(d₁)√T, in option currency per underlying unit.
- At T = 0 use the expiry payoff. For σ = 0 and T > 0, use C = max(A − B, 0) and P = max(B − A, 0). Avoid quoting undefined Greeks at payoff kinks.

## Worked example

S = K = $100, T = 1 year, r = 5%, q = 2%, and σ = 20%. Then d₁ = 0.25, d₂ = 0.05, A = $98.0199, and B = $95.1229. C = $9.2270 and P = $6.3301 per underlying unit. C − P = $2.8969 using unrounded inputs. Call delta is 0.5869 and vega is $0.3790 per volatility point.

## Pitfalls

- Pricing an American or path-dependent contract with a European payoff formula.
- Forgetting dividend yield in d₁ or in the discounted spot.
- Treating 20% volatility as 20 or annualizing an already annualized input.
- Mixing trading-day counts with a calendar day-count convention without converting.
- Multiplying vega by 100 or confusing per-unit premium with total contract premium.

## Deliver and verify

Give an input and source table, the pricing equations and intermediate d₁, d₂, A and B, and a separate results table with option type, unit value and requested Greeks with units. Label the price as theoretical and use the actual contract multiplier if supplied.

1. Compute both legs internally and verify C − P = A − B.
2. Check max(A − B, 0) ≤ C ≤ A and max(B − A, 0) ≤ P ≤ B.
3. If delta or vega is reported, bump the relevant input symmetrically and compare the finite-difference sensitivity where the formula is smooth.
