---
name: monte-carlo-simulation
description: "Builds a reproducible Monte Carlo simulation from user-selected inputs and distributions, with assumptions, separate formulas, and validation checks."
---

# Monte Carlo Simulation

Simulate a defined financial outcome from explicit uncertainty assumptions. Keep model risk separate from the sampling error created by running finitely many trials.

## Inputs and conventions

**Default:** 10,000 trials with recorded seed 42 and a named random-number generator, independent draws only when independence is justified or labeled as a baseline, and nearest-rank percentiles. Use the same time basis and currency across inputs. For a present-value model, default to end-of-period cash flows and a matching effective discount rate. Input probabilities as decimals, state the interpretation of distribution parameters, and distinguish simple from log changes. Start with a deterministic baseline while any stochastic inputs remain unspecified. Ask at most two material questions, such as which uncertain driver to model or what dependence matters most.

Fit distributions or define scenarios only from supplied or supportable assumptions. If inputs are correlated and normal, factor their covariance. For nonnormal marginals, a copula separates marginal behavior from dependence. Label latent correlation and check realized correlations because those can differ from latent parameters. For time series, preserve material serial dependence through a fitted process or block resampling with a stated block length.

## Formulas

- Given input vector Xⱼ on trial j, apply outcome Yⱼ = f(Xⱼ) for the supplied model f. Example NPV model Yⱼ = Σ CFⱼₜ/(1 + r)ᵗ, where CFⱼₜ is signed currency cash flow at year t, including t = 0, and r is the decimal effective annual discount rate.
- For a multivariate normal input, Xⱼ = μ + LZⱼ, where μ is the vector of input means, Zⱼ has independent unit standard normal components, and lower-triangular L satisfies L × transpose(L) = Σ. The covariance entry Σ[a,b] has units of input a times input b. For specified marginals Fᵢ, inverse-CDF sampling uses Xᵢ = Fᵢ⁻¹(Uᵢ), where Uᵢ is uniform on (0, 1) and Xᵢ is in its original units. A Gaussian copula obtains the uniforms by applying the standard normal CDF to correlated standard normals.
- With N independent trials, sample mean Ȳ = Σ Yⱼ/N, sample SD s = √[Σ(Yⱼ − Ȳ)²/(N − 1)], and Monte Carlo standard error of the mean = s/√N. All have outcome units. For probability p in (0, 1], nearest-rank quantile Qₚ is sorted outcome at rank ceil(pN), counted from 1. Estimated probability of falling below threshold h in outcome units = count(Yⱼ < h)/N.

## Worked example

For an undiscounted profit model, revenue is $120 with probability 60% and otherwise $70, and cost is $100. A toy run feeds uniform draws 0.64, 0.03, 0.28, 0.22, 0.74, 0.68, 0.89, 0.09, 0.42, 0.03 into that rule. Six outcomes are $20 and four are −$30. Mean is $0.00, sample SD $25.82, standard error $8.16, 90th percentile $20 and fraction below $0 is 40%. The exact mean from the two weighted payoffs is $0.00.

## Pitfalls

- Using negative volumes or prices from an unbounded distribution where they are impossible.
- Treating common drivers as independent or using a correlation matrix that cannot be factored.
- Mixing annual and periodic volatilities or changing dependence through clipping without checking.
- Using a tiny trial count for extreme quantiles or treating simulation SE as model uncertainty.
- Reporting an assumed probability or simulated percentile as an observed outcome.

## Deliver and verify

Show input, unit, marginal parameters, dependence and source separately from the model formulas, seed, generator, trial count and quantile rule. Report the deterministic base, mean, SD, mean SE, selected quantiles and threshold frequency. If no executable capability is available, show the sampling procedure and identify results that have not been run.

1. Disable randomness and reproduce the deterministic case.
2. Check sampled ranges, key marginal moments and dependence against their targets at a stated tolerance.
3. Rerun with the same configuration to reproduce the result and with more trials or independent seeds to check mean and tail stability.
