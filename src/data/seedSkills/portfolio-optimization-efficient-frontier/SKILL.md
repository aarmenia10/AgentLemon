---
name: portfolio-optimization-efficient-frontier
description: "Builds an educational efficient frontier from user-supplied return and covariance assumptions and explicit portfolio constraints."
---

# Portfolio Optimization and Efficient Frontier

Trace the mean–variance efficient frontier for a defined asset universe and constraints. Report the allocations as model outputs tied to the stated input estimates.

## Inputs and conventions

**Default:** fully invested, long-only, no leverage or transaction costs, arithmetic simple total returns in a common currency, and annualized results. Estimate from aligned periods if supplied estimates are absent, and label sample means as estimates. Start with compatible data. Ask at most two material questions, such as which portfolio constraint applies or what expected-return and covariance data are available.

Keep returns, covariance and any supplied risk-free rate on the same horizon. For m observations per year, the arithmetic annualization approximation is mu_annual = m × mu_period and cov_annual = m × cov_period under the uncorrelated-increment approximation. The period inputs are mu_period (expected return vector) and cov_period (covariance matrix). Annual volatility is √m times periodic volatility. Use an actual horizon model when compounding or serial dependence matters. Convert an annual effective risk-free rate to a periodic rate as (1 + rₐ)^(1/m) − 1 if working in period returns, with the same period and date basis. Use a common sample to avoid incompatible covariance entries.

## Formulas

Let w be the column vector of portfolio weights (decimal fractions), wᵀ its transpose, μ the vector of expected decimal returns over the chosen horizon, and Σ the covariance matrix of those returns in decimal return squared. If estimating, Σ[i,j] = Σ over t of [(Rᵢₜ − μ̂ᵢ) × (Rⱼₜ − μ̂ⱼ)]/(n − 1) for n aligned return observations, where R is the observed simple return for an asset and period, and μ̂ is the asset's sample mean. The subscripts identify assets i, j and time t.

- Portfolio expected return (R_p) = wᵀ × μ. Variance vₚ = wᵀ × Σ × w. Volatility vol_p = √vₚ is in decimal return units. Sharpe ratio, if requested and r_f is supplied, is (R_p − r_f)/vol_p, dimensionless with both returns on the same horizon and vol_p > 0.
- Find the global minimum-variance portfolio by minimizing wᵀ × Σ × w subject to Σ over i of wᵢ = 1 and the stated weight limits. For each efficient target return R at or above the minimum-variance portfolio's return, minimize the same objective with wᵀ × μ ≥ R and those constraints. Determine the maximum feasible R under the limits before tracing the frontier.
- For two assets with only full investment and long-only constraints, the minimum-variance weight in asset 1 is w₁ = (v₂ − c)/(v₁ + v₂ − 2c), clipped to [0, 1] when the denominator is positive. Here v₁ and v₂ are asset return variances and c their covariance, all on the chosen horizon. w₂ = 1 − w₁. If the denominator is zero, variance is constant under full investment. Use the higher expected return if variance ties.

## Worked example

Assets A and B have annual expected returns of 6% and 10%, volatilities of 10% and 20%, and zero covariance. Minimum variance gives weights 80% A and 20% B, return 6.80%, volatility 8.94%. Targeting 8% gives 50% in each, with volatility 11.18%. The maximum feasible 10% target holds 100% B at 20.00% volatility.

## Pitfalls

- Mixing monthly covariance with annual expected returns or averaging asset volatilities to get portfolio volatility.
- Filling missing returns with zeros or combining pairwise histories into an invalid covariance.
- Calling the lower-return branch below the minimum-variance point efficient.
- Accepting infeasible concentrated weights or solver output with violated constraints.
- Presenting small changes in noisy inputs as precise differences in allocation quality.

## Deliver and verify

Show data and estimates, horizon, constraints and equations separately. Provide frontier points with target and achieved return, volatility, weights and solver status. Include a feasible baseline such as equal weight when allowed, and show how selected results change under a specified input perturbation.

1. Check covariance symmetry and positive semidefiniteness within numerical tolerance. Identify any covariance adjustment and its effect.
2. Verify weight sum, bounds, achieved return and solver residuals at each point.
3. Recalculate return and risk from the returned weights and verify reported efficient points are not dominated by the feasible baseline or another point.
