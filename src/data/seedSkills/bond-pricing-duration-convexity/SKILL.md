---
name: bond-pricing-duration-convexity
description: "Prices a user-specified bond and calculates duration and convexity from explicit cash flows, yield convention, and settlement assumptions."
---

# Bond Pricing, Duration, and Convexity

Price a fixed-rate bullet bond at settlement and measure sensitivity to its own yield. For callable, floating-rate, amortizing, irregular coupon, or ex-coupon issues, establish the correct cash flows and market convention before applying a pricing rule.

## Inputs and conventions

**Default:** nominal annual yield compounded at coupon frequency, regular semiannual coupons, and an actual-days coupon-period fraction for the generic example. Use the instrument's day-count, payment calendar, settlement and ex-coupon treatment when known. Quote clean and dirty price per 100 face and identify any requested whole-position value. Default shock is +100 basis points (bp). Start when terms are sufficient. Ask at most two material questions, usually about settlement or yield basis.

## Formulas

Let F be face value in currency, c the annual coupon rate in decimals, m coupon payments per year, and y the nominal annual yield in decimals. Coupon cash is C = Fc/m. The cash flow CFᵢ at remaining payment i includes the coupon plus F at final maturity. Let w be the day-count fraction from settlement to next coupon, measured in coupon periods. For regular coupons, kᵢ = w + i − 1 coupon periods and a = 1 − w is the elapsed fraction. On a coupon date after payment, use a = 0 and start with the next coupon.

- b = 1 + y/m. Present value PVᵢ = CFᵢ/b^(kᵢ). Dirty price P = Σ PVᵢ. Accrued interest AI = C × a. Clean price = P − AI. These are currency on face F. Multiply by 100/F for a per-100 quote.
- Macaulay duration Dmac = Σ[(kᵢ/m)PVᵢ]/P in years. Modified duration Dmod = Dmac/b, the negative proportional dirty-price derivative with respect to decimal annual yield.
- Convexity X = Σ[kᵢ(kᵢ + 1)PVᵢ]/[P(mb)²], the proportional second derivative with respect to decimal annual yield, conventionally in years squared.
- For a decimal annual yield shock dy (1 bp = 0.0001), estimated fractional dirty-price change = −Dmod × dy + 0.5 × X × (dy)². Also reprice each cash flow at y + dy. At fixed settlement, accrued interest stays fixed.

## Worked example

Face $100, coupon 6%, y = 8% nominal with semiannual compounding, and three coupons left. Settlement is halfway through a coupon period, so k = 0.5, 1.5, 2.5 and cash flows are $3, $3, $103. PVs are $2.9417, $2.8286, and $93.3800. Dirty price is $99.1503, accrued is $1.5000, and clean price is $97.6503. Dmac = 1.2061 years, Dmod = 1.1597, and X = 1.9346. A +100 bp shift gives dirty price $98.0101 by approximation and $98.0100 by repricing.

## Pitfalls

- Discounting from trade date or maturity instead of settlement.
- Using whole coupon periods when settlement falls between payments.
- Applying duration to the clean price when the derivatives were taken on the dirty price.
- Entering 100 bp as a rate of 1.00 instead of 0.01.
- Using fixed-cash-flow duration when a rate shift can change call exercise or coupons.

## Deliver and verify

Separate assumptions and equations from a cash-flow table with date, periods from settlement, coupon, principal, discount factor, and PV. Report clean, accrued, dirty, durations, convexity, and each yield scenario's approximate and exact dirty price plus the difference.

1. Verify coupon dates, principal paid once, and clean plus accrued equals dirty.
2. Check that the sum of PVs reproduces dirty price and that 1 + y/m > 0.
3. Reprice on small positive and negative yield bumps and compare first and second derivatives with modified duration and convexity.
