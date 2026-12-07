---
name: wacc-calculator
description: "Calculates a transparent weighted average cost of capital from user-supplied capital structure, financing costs, tax rate, and sources."
---

# WACC Calculator

Compute the weighted average cost of capital for nominal unlevered operating cash flows in a stated currency. Show how each component contributes.

## Inputs and conventions

**Default:** current market or defensible target market-value capital weights, effective annual nominal component costs, and a marginal tax shield only on deductible debt interest. Exclude preferred capital only when it is absent. Start with supplied components and show a partial build when inputs are missing. Ask at most two material questions, such as the target capital structure or current marginal borrowing cost.

Use equity market cap and observable debt values or a labeled approximation for nontraded debt. Use the incremental long-term borrowing rate or a representative market yield adjusted for material differences, with maturity and currency appropriate to cash flows. Use the source quote's compounding and day-count basis for conversion. For nominal annual yield j with m compounding periods per year, effective annual cost = (1 + j/m)ᵐ − 1. Convert continuous rate b to exp(b) − 1. Match nominal or real and currency bases for all component costs and the discounted cash flows. Quote tax losses, deductibility caps or changing leverage separately when material.

## Formulas

E, D and P are market values of common equity, debt and preferred capital in a single currency. V = E + D + P. Weights wₑ = E/V, w_d = D/V, and wₚ = P/V are decimal fractions, with V > 0.

- Use supplied annual cost of equity kₑ or CAPM kₑ = Rf + equity beta × ERP. Rf and ERP are annual risk-free rate and forward equity risk premium in decimals; equity beta is dimensionless levered equity beta for the chosen business and capital structure.
- For peer betas under the zero-debt-beta approximation and a usable tax shield, asset beta = equity beta/[1 + (1 − τ) × peer D/E] and target equity beta = asset beta × [1 + (1 − τ) × target D/E]. Use the peer's market debt-to-equity ratio to unlever and the target's ratio to relever. The asset beta is dimensionless, and τ is marginal tax rate in decimals. Label other debt-risk assumptions explicitly.
- With pre-tax annual cost of debt k_d, after-tax debt cost = k_d(1 − τ) when the shield applies to all interest. Otherwise use a supported effective shield or model taxes separately. Preferred cost kₚ = annual preferred dividend/share price for perpetual level fixed dividends when appropriate. Both numerator and denominator are in currency per preferred share.
- WACC = wₑ × kₑ + w_d × k_d × (1 − τ) + wₚ × kₚ, an effective annual decimal under these conventions. Show each weighted component in percentage points.

## Worked example

Use $60m equity, $30m debt and $10m preferred. Rf = 4%, equity beta = 1.2 and ERP = 5%, giving cost of equity of 10.00%. Pre-tax debt cost of 6% at a 25% marginal tax rate gives 4.50% after tax. Preferred costs 8%. Weighted contributions are 6.00, 1.35 and 0.80 percentage points. WACC is 8.15%.

## Pitfalls

- Using book equity by default or mixing target and current weights.
- Using an outstanding debt coupon as the marginal debt cost when yields have moved.
- Applying an interest tax shield to equity, preferred dividends or nondeductible interest.
- Using unlevered beta directly in CAPM for a levered target.
- Discounting equity cash flows at WACC or mismatching nominal, currency or maturity bases.

## Deliver and verify

Show the valuation date and a component table with market value or target weight, basis, cost source, pre-tax cost, effective tax treatment, after-tax cost and contribution. Put formulas and beta assumptions separately, then report WACC and the intended cash-flow basis. Include component sensitivity only where the required assumptions are available.

1. Verify weights sum to 100% and all component costs have the same annual and currency basis.
2. Recalculate the debt shield once and sum contributions to WACC.
3. For nonnegative weights confirm WACC lies between the included after-tax component costs.
