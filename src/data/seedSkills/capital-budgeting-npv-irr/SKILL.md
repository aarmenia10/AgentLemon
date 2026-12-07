---
name: capital-budgeting-npv-irr
description: "Evaluates user-provided project cash flows with NPV, IRR, and related checks using explicit timing and discount-rate assumptions."
---

# Capital Budgeting NPV and IRR

Use this skill to analyze a project cash-flow series without inventing costs, benefits, or hurdle rates.

## Ask first

Ask for the initial investment, dated or period-based cash flows, discount rate and its source, currency, cash-flow timing, project life, and whether projects are mutually exclusive. Ask for taxes, working capital, salvage value, and other relevant costs if they apply. If the user lacks a source or input, ask rather than filling it in.

## Steps

1. Establish the cash-flow timeline, whether flows occur at period start or end, and the investment date.
2. Separate sourced cash flows and assumptions from formulas. Preserve nominal or real basis and currency consistently.
3. Calculate NPV at the user-provided discount rate and IRR from the complete cash-flow series.
4. If the cash-flow signs change more than once, flag that IRR may be multiple or misleading; calculate MIRR only with user-provided finance and reinvestment rates.
5. Add payback or discounted payback only when requested, and state that these do not replace NPV.
6. Compare alternatives only on a consistent horizon and disclose any unmodeled constraints.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** dated project cash flows, discount rate, and sources
- **Formulas:** NPV, IRR, and requested supplementary measures
- **Results:** value, currency, timing basis, and interpretation
- **Assumptions:** taxes, financing, terminal values, and exclusions
- **Sanity checks:** timeline, signs, discounting, and multiple-IRR warnings
- **Limitations:** missing data and unmodeled alternatives

If no executable file can be produced, provide the cash-flow table and formulas and state no file was created.

## Quality check

Check cash-flow timing, initial outlay sign, currency, discount rate period, and all NPV/IRR calculations. Do not assume a hurdle rate or claim that a positive NPV guarantees success. This is educational, not investment advice; verify all numbers against the user's sources.
