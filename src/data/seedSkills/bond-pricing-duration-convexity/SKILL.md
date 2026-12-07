---
name: bond-pricing-duration-convexity
description: "Prices a user-specified bond and calculates duration and convexity from explicit cash flows, yield convention, and settlement assumptions."
---

# Bond Pricing, Duration, and Convexity

Use this skill to calculate a bond's modeled price sensitivity under clearly stated assumptions.

## Ask first

Ask for face value, coupon rate and frequency, maturity, settlement date, yield, compounding convention, day-count rule, currency, and whether the price should include accrued interest. Ask for the source and date of each input. If a feature such as a call or floating coupon is relevant, ask for its terms before modeling.

## Steps

1. Establish coupon dates, settlement timing, day-count convention, compounding, and clean or dirty price basis.
2. Keep user-supplied terms and yield inputs separate from formulas.
3. Discount each remaining coupon and principal cash flow to settlement to calculate price.
4. Calculate Macaulay duration, modified duration, and convexity using the stated yield convention and cash-flow timing.
5. Estimate a price change for a user-selected yield shift using duration and convexity, and compare with a direct repricing when possible.
6. Disclose conventions, accrued interest, optionality, and any bond features not modeled.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Bond inputs:** terms, settlement, currency, yield convention, and sources
- **Cash flows:** dates, coupon, principal, discount factor, and present value
- **Price:** clean price, accrued interest, and dirty price when applicable
- **Risk measures:** Macaulay duration, modified duration, and convexity
- **Scenario:** user-selected yield change and estimated or repriced result
- **Checks and limits:** cash-flow tie-out, convention, and omitted features

If executable output cannot be created, provide the formulas and state no file was produced.

## Quality check

Verify dates, coupon schedule, day-count and compounding conventions, discount factors, accrued interest, and units. Compare duration-convexity approximation with direct repricing and disclose differences. This is educational, not investment advice; check all terms and numbers against the user's sources.
