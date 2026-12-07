---
name: binomial-option-pricing
description: "Builds a discrete-time option valuation tree from user-approved inputs, exercise rules, and model assumptions."
---

# Binomial Option Pricing

Use this skill to model an option over discrete time steps with a transparent recombining or user-specified tree.

## Ask first

Ask for call or put, underlying price, strike, expiry, step count, risk-free rate, volatility or up/down factors, dividend yield, exercise style, valuation date, currency, and source for each input. Ask whether the user wants a spreadsheet or runnable code. If a required parameter is missing, ask for it or present assumptions for approval before calculating.

## Steps

1. Confirm the model convention, step length, compounding, dividends, and whether exercise is European or American.
2. Keep raw inputs and approved assumptions separate from formulas.
3. Construct the price tree and calculate risk-neutral probabilities using the chosen model parameters.
4. Verify each risk-neutral probability is between zero and one; stop and explain if assumptions violate the model conditions.
5. Calculate terminal payoffs and work backward through the tree, applying early exercise only when the user requested American exercise.
6. Check convergence as steps increase when appropriate and compare with another model only if its inputs and assumptions are compatible.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** contract terms, rates, tree parameters, steps, and sources
- **Assumptions:** model convention, dividend treatment, and exercise style
- **Tree:** underlying values and option values by step
- **Result:** modeled option value and units
- **Checks:** risk-neutral probabilities, payoff bounds, and convergence
- **Limitations:** discretization and omitted contract features

If code or a spreadsheet cannot be created, provide the equations and state that no executable model was produced.

## Quality check

Verify the probability formula, rate conversion, time step, payoff, backward induction, exercise rule, and bounds. Do not silently substitute volatility or interest rates. This is educational, not investment advice; check all numbers against the user's sources.
