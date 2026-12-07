---
name: portfolio-optimization-efficient-frontier
description: "Builds an educational efficient frontier from user-supplied return and covariance assumptions and explicit portfolio constraints."
---

# Portfolio Optimization and Efficient Frontier

Use this skill to study risk-return tradeoffs under assumptions chosen by the user; it does not recommend an allocation.

## Ask first

Ask for the assets, return series or expected-return estimates, covariance data or source history, currency, time horizon and frequency, risk-free rate if needed, short-sale and concentration constraints, and objective. Ask for the data date and source. If inputs are inaccessible, ask the user to paste them.

## Steps

1. Align asset identifiers, dates, frequencies, currencies, and return definitions. Check missing observations and survivorship limitations.
2. Keep sourced observations and user-approved estimates separate from formulas and optimization constraints.
3. Compute or inspect the expected-return vector and covariance matrix. Check symmetry, units, and positive semidefiniteness; disclose any repair or failure.
4. Solve the requested mean-variance problem subject to explicit constraints and create frontier points across supported target returns or risk levels.
5. Compare results with a stated baseline, show weights and expected risk-return estimates, and test sensitivity to expected-return and covariance assumptions.
6. Explain estimation error and why optimized historical inputs do not guarantee future results.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** asset returns or estimates, covariance, time basis, sources, and constraints
- **Method:** objective, optimization equations, and solver status
- **Frontier:** risk and expected return for each point
- **Weights:** asset weights for selected frontier points
- **Sensitivity:** changes under user-approved input variations
- **Checks and limits:** weight constraints, covariance checks, missing data, and estimation risk

If no executable file can be created, provide the equations and result structure and say no optimization was run.

## Quality check

Check units, time scaling, covariance validity, sum of weights, short-sale and concentration limits, solver status, and baseline comparison. Do not turn model weights into a recommendation. This is educational, not investment advice; verify all inputs against the user's sources.
