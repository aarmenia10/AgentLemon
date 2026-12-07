---
name: capital-budgeting-npv-irr
description: "Evaluates user-provided project cash flows with NPV, IRR, and related checks using explicit timing and discount-rate assumptions."
---

# Capital Budgeting NPV and IRR

Evaluate a project's incremental cash flows from a stated valuation date. Use NPV at the applicable hurdle rate to compare value created by mutually exclusive projects with comparable horizons and scope.

## Inputs and conventions

**Default:** nominal after-tax project cash flows in one currency, annual effective hurdle rate, year-end periods, and investment at time zero. Treat outlays as negative and receipts as positive. With actual dates, default to ACT/365 fixed and a dated IRR. Start with the available cash flows, or give the NPV function if the hurdle rate is absent. Ask at most two material questions, such as the hurdle rate or when a major cash flow occurs.

Include incremental capex, opportunity costs, cannibalization, changes in operating working capital, and after-tax salvage or cleanup. Exclude sunk costs. If discounting unlevered project cash flows at a financing-inclusive hurdle rate, keep debt proceeds and debt service out of those cash flows. Match nominal rates with nominal cash flows and real rates with real cash flows.

## Formulas

Let CFᵢ be signed incremental cash flow i in currency, tᵢ the elapsed time from valuation in years (including t₀ = 0), and r the effective annual discount rate as a decimal. For dated flows tᵢ = elapsed calendar days/365. For a periodic effective rate rₚ with m periods per year, r = (1 + rₚ)ᵐ − 1.

- Present value PVᵢ = CFᵢ/(1 + r)^(tᵢ) and NPV(r) = Σ PVᵢ, both in currency.
- IRR is a real annual effective rate ρ > −1 solving Σ CFᵢ/(1 + ρ)^(tᵢ) = 0. Combine flows at the same time. If signs change more than once, examine an NPV profile, search the relevant rate domain and state which roots were found, or report that a unique IRR could not be established.
- If requested and rates are supplied, MIRR = [FV₊/(−PV₋)]^(1/H) − 1. H is project years, FV₊ is positive flows compounded to the end at the annual reinvestment rate, and PV₋ is negative flows discounted to inception at the annual finance rate. Both aggregates are currency.

## Worked example

A project spends $1,000 at inception and receives $600 at each of years 1 and 2. At 10%, the inflow PVs are $545.45 and $495.87, giving NPV of $41.32. The annual IRR is 13.0662%. At the unrounded IRR the NPV is zero to the cent.

## Pitfalls

- Discounting the time-zero cash flow one period in a spreadsheet NPV calculation.
- Mixing real cash flows and nominal rates or monthly cash flows and annual periodic exponents.
- Omitting taxes on salvage, working capital recovery, or liabilities at exit.
- Counting interest or funding twice when the hurdle rate already reflects financing.
- Using a single solver guess for nonconventional flows or ranking mutually exclusive projects by IRR despite different timing or scale.

## Deliver and verify

Show the valuation date and input basis, then the formulas separately from a table with date or period, cash-flow item, signed amount, elapsed years, factor and PV. Report NPV, IRR status and roots found, and the incremental NPV comparison when appropriate. Flag unequal lives and explain when a common-horizon or equivalent annual comparison requires a repeatability assumption.

1. Tie the signed cash-flow timeline to the project inputs, including the terminal items and time-zero treatment.
2. Independently sum discounted flows and verify NPV at 0% equals the undiscounted total.
3. Substitute each reported IRR into NPV and verify the residual against the currency precision.
