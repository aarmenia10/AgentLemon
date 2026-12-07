---
name: wacc-calculator
description: "Calculates a transparent weighted average cost of capital from user-supplied capital structure, financing costs, tax rate, and sources."
---

# WACC Calculator

Use this skill to calculate a weighted average cost of capital for an educational model.

## Ask first

Ask for the valuation date, currency, market or book basis for capital weights, market value of equity and debt, cost of equity, pre-tax cost of debt, marginal tax rate, and any preferred financing. Ask for the source and date of each input. If an input is missing, request it or ask whether the user wants a clearly labeled assumption for approval before calculating.

## Steps

1. Define the capital components included and the basis for each weight. Do not mix market and book values without explaining the choice.
2. Record user-provided costs, tax treatment, and sources in an input section separate from formulas.
3. Calculate component weights and after-tax cost of debt using the user's stated tax convention.
4. Compute the weighted average using the appropriate capital components. Show the formula and percentage units.
5. Test that weights sum to 100%, the tax adjustment is applied once, and the result is consistent with component costs.
6. If the WACC is intended for a valuation, identify which cash flows and currency it must match and ask the user to confirm the alignment.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** capital values, financing costs, tax rate, valuation date, and sources
- **Weights:** formula and percentage by component
- **Calculation:** weighted component costs and final WACC
- **Assumptions:** capital basis, tax convention, and any user-approved estimates
- **Sanity checks:** weight total, units, and rate comparisons
- **Limitations:** missing sources and method choices

If no executable file can be created, show the formula and input table and say no file was produced.

## Quality check

Verify each rate and capital value against the user's sources, confirm compatible dates and currency, check weights and tax treatment, and disclose unresolved assumptions. This is educational, not investment advice; users must check every number against their own sources.
