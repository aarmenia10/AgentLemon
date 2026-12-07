---
name: dcf-valuation-model
description: "Builds an educational discounted cash flow model using user-supplied financial data and explicit, reviewable assumptions."
---

# DCF Valuation Model

Build an unlevered discounted cash-flow valuation with a forecast, terminal value and bridge to common equity.

## Inputs and conventions

**Default:** nominal annual periods, effective annual WACC, end-of-year discounting, and a perpetuity terminal case when a sustainable growth assumption is supplied. Use one currency and units throughout. If dates are irregular, state the year-fraction rule, such as ACT/365 fixed. Start with sourced operating assumptions and build the forecast even if the discount or terminal input is missing. Ask at most two material questions, such as the WACC or the sustainable terminal assumption. Provide a parameterized result if needed.

Forecast volume and price or revenue growth, operating margin, cash taxes on operations, reinvestment and noncash working capital. Exclude interest and financing flows. For changing rates or tax regimes use period-specific inputs. If using mid-year discounting, show the precise timing of both forecast flows and terminal value. State whether the terminal value is measured at the end of the final year or under a separately derived mid-year convention.

## Formulas

All money terms are in the stated currency scale. t is the year index, N the final forecast year, and changes in balances mean current period minus prior period.

- EBITₜ = revenueₜ − operating expensesₜ including D&A. NOPATₜ = EBITₜ(1 − taxₜ), where taxₜ is the decimal cash operating tax rate in the simple case. Model tax losses and credits separately if material.
- FCFFₜ = NOPATₜ + D&Aₜ − CapExₜ − change in NWCₜ. D&A is depreciation and amortization. CapEx is capital expenditure, entered as positive investment. NWC is noncash operating current assets less operating current liabilities. An increase uses cash.
- With annual weighted average cost of capital (WACC) w and terminal growth g in decimals, TV at year N = FCFF_(N+1)/(w − g), requiring w > g. Use FCFF_(N+1) = normalized FCFF_N × (1 + g) only if the base is already steady-state. Check reinvestment against g = reinvestment rate × incremental after-tax return on invested capital, all dimensionless annual ratios. Alternatively TV = M × EBITDA_N for an exit EV/EBITDA multiple M in turns matched to that metric's period.
- Operating enterprise value (EV) = Σ[FCFFₜ/(1 + w)ᵗ] + TV/(1 + w)ᴺ. With varying annual w, discount by the product of (1 + w) over the elapsed periods. Common equity = operating EV + excess cash and other non-operating assets − debt − preferred equity − noncontrolling interests and other senior claims. Per-share value = common equity/current dilution-adjusted shares, with consistent treatment of convertible and option claims.

## Worked example

Inputs in $m for years 1 and 2 are EBIT (30, 34), D&A (4, 4), CapEx (5, 6), and increases in NWC (1, 1), with 25% tax. FCFF is $20.50m and $22.50m. Using normalized year 2, 2% terminal growth and 10% WACC, next FCFF is $22.95m and TV is $286.875m. Forecast PVs are $18.64m and $18.60m, and terminal PV is $237.09m. Unrounded values give EV of $274.32m. With $10m excess cash, $60m debt and 10m shares, common equity is $224.32m or $22.43 per share. Terminal PV is 86.43% of EV.

## Pitfalls

- Using nominal cash flows with a real WACC or mixing currencies.
- Discounting equity cash flows at WACC or deducting interest in FCFF.
- Double-counting year N FCFF or omitting the year N+1 growth step.
- Using g ≥ w or extrapolating peak margins without funding stable growth.
- Adding operating cash or including assumed claims twice in the equity bridge.

## Deliver and verify

Show assumptions and equations separately from a year-by-year table with revenue, EBIT, taxes, NOPAT, D&A, CapEx, change in NWC, FCFF, factor and PV. Report TV, terminal PV share of EV, equity bridge and per-share output. Show valid WACC × terminal growth or WACC × exit multiple sensitivities, marking invalid cells.

1. Tie each FCFF and discount factor to its forecast and timing.
2. Confirm w > g and positive, sustainable terminal economics for the perpetuity case.
3. Tie forecast PV plus terminal PV to EV and reconcile EV through common equity and shares.
4. Recompute at a higher WACC and check that value falls when all modeled future cash flows are positive.
