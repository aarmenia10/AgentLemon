---
name: break-even-analysis
description: "Calculates a user-defined operating, cash, or accounting break-even point from sourced fixed costs, variable costs, prices, and product mix."
---

# Break-Even Analysis

Calculate the sales threshold for a stated profit or cash measure within a range where selling prices, per-unit costs, and fixed costs are stable.

## Inputs and conventions

**Default:** single product, accounting operating break-even (EBIT = 0), inputs on one stated period and currency basis, excluding financing and tax. Depreciation is included in accounting operating costs and removed for a cash operating break-even. If a cash target includes debt service, taxes, working capital or capital spending, specify those flows and their timing explicitly. Compounding is unnecessary for a single period. Start with the inputs available. Ask at most two material questions, such as the cost period or the mix if multiple products are in scope.

## Formulas

Let p and v be net realized selling price and variable cost in currency per unit, F fixed costs in currency per period, and Q units sold per period. Enter costs as positive amounts. For the selected cost definition:

- Unit contribution c = p − v, contribution margin ratio m = c/p for p > 0, revenue R = pQ, and operating result Π = cQ − F, both R and Π in currency per period.
- For F > 0 and c > 0, exact break-even Q* = F/c and revenue R* = F/m. For indivisible units, minimum non-loss sales are ceil(Q*) at the resulting revenue p × ceil(Q*). With F > 0 and c ≤ 0, there is no positive sales threshold.
- For a fixed unit mix, choose a feasible sales bundle with bᵢ units of product i. Bundle contribution C = Σ [bᵢ × (pᵢ − vᵢ)] and revenue B = Σ (bᵢ × pᵢ), both currency per bundle. Required bundles per period are F/C if C > 0, rounded up for whole bundles. For revenue-share weights sᵢ (decimal fractions summing to 1), use blended ratio M = Σ (sᵢ × mᵢ) and break-even revenue F/M for M > 0.
- If costs jump at capacity thresholds, calculate each threshold with that range's prices and costs, and accept it only if it lies within the range.

## Worked example

A product sells for $19 with variable cost $12 per unit and fixed cost $1,000 per month. Contribution is $7 per unit (36.84% of sales). Exact break-even is 142.86 units or $2,714.29 per month. The first feasible whole-unit threshold is 143 units and $2,717 of sales. Operating profit is $1 at 143 units and a $6 loss at 142.

## Pitfalls

- Dividing fixed costs by price or gross margin when selling costs vary with volume.
- Mixing annual fixed costs with monthly sales targets or using gross prices before discounts.
- Weighting contribution ratios by a unit mix when the weights need to be revenue shares.
- Rounding down when partial units or bundles cannot be sold.
- Extending a threshold beyond capacity or past a step increase in fixed costs.

## Deliver and verify

Show a cost classification table with item, period, sign, and included measure. Put formulas separately from the results table with contribution, exact threshold, feasible whole-unit or bundle threshold, revenue, and capacity status. For sensitivities, show the changed price, cost or mix and recomputed threshold.

1. Recompute operating result at the exact threshold and check it is zero within rounding.
2. Check that the first feasible whole count covers costs and the preceding count does not when a positive threshold exists.
3. Reconcile mix weights or bundle counts to the stated mix and verify volume against the relevant capacity range.
