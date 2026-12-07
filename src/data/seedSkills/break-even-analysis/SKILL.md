---
name: break-even-analysis
description: "Calculates a user-defined operating, cash, or accounting break-even point from sourced fixed costs, variable costs, prices, and product mix."
---

# Break-Even Analysis

Use this skill to calculate a break-even threshold from explicit user-provided cost and revenue assumptions.

## Ask first

Ask whether the user wants operating, cash, or accounting break-even; identify the period, currency and units, fixed costs, price and variable cost per unit, product mix if applicable, and source for each value. Ask whether the output should include units, revenue, or both. If a cost or mix assumption is missing, ask for it rather than inventing a value.

## Steps

1. Define the break-even measure, period, unit of sale, and scope of costs included.
2. Keep sourced inputs and user-approved assumptions separate from formulas.
3. For a single product, calculate contribution per unit and break-even units as fixed costs divided by positive contribution per unit. Calculate revenue break-even using the contribution margin ratio when valid.
4. For multiple products, use only a user-provided sales mix to calculate a weighted contribution margin and explain that a changed mix changes the result.
5. Distinguish operating, cash, and accounting break-even treatments, including depreciation, financing, or taxes only when requested and sourced.
6. Add sensitivity to user-selected prices, costs, or mix and check the result against zero contribution, capacity, and whole-unit constraints.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Scope:** break-even definition, period, and product mix
- **Inputs:** price, costs, volume assumptions, units, and sources
- **Formulas:** contribution margin, break-even units, and break-even revenue
- **Results:** relevant thresholds with units and rounding method
- **Sensitivity:** user-approved changes in key drivers
- **Sanity checks:** contribution sign, cost coverage, capacity, and rounding
- **Limitations:** excluded costs and assumptions

If an executable file cannot be produced, provide the formula table and state that no file was created.

## Quality check

Check that fixed and variable costs use the same period and scope, contribution margin is positive, product mix is user-supplied, units are consistent, and rounded units cover the threshold. This is educational, not investment advice; verify all numbers against the user's sources.
