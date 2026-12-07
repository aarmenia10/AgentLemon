---
name: comparable-companies-analysis
description: "Builds a transparent comparable-company valuation from user-provided company, peer, and dated market data."
---

# Comparable Companies Analysis

Estimate a subject's implied value from public peers, with an auditable peer selection and a bridge from enterprise value to common equity.

## Inputs and conventions

**Default:** median of valid comparable peer multiples, using market inputs from one valuation date, LTM operating metrics available on that date, and a common currency when comparing absolute amounts. Use EV/EBITDA for suitable operating companies with positive comparable EBITDA. Consider P/E or P/B for financial institutions where debt is part of operations, and EV/revenue for loss-making operating companies with comparable margins or a clear path to comparable margins. Start with the supplied peer data. Ask at most two material questions, such as valuation date or an unresolved definition of EBITDA.

Screen for business model, customers, geography, size, growth, margins and capital intensity. Record a reason for each inclusion and exclusion before inspecting the valuation result. Align lease treatment, noncontrolling interests, one-off adjustments, fiscal periods and GAAP versus adjusted measures. Use NTM estimates only with comparable forecast horizons and dated sources. No compounding applies to a multiple.

## Formulas

P is share price in local currency per share, N is corresponding current shares outstanding, and M = P × N is common market capitalization. D is debt, Pr preferred equity, MI noncontrolling interest, and C excess cash and other non-operating liquid assets, in currency. Define the treatment of leases, investments and other claims explicitly.

- EV = M + D + Pr + MI − C. Use a consistent debt and cash basis across peers and the subject. LTM metric = most recent full-year metric + current year-to-date metric − prior comparable year-to-date metric, all as reported or consistently normalized.
- EV/EBITDA = EV divided by EBITDA, and P/E = M divided by earnings attributable to common shareholders. Both are in turns (×). Exclude invalid denominators from the relevant multiple and retain the peer with a reason. Present an economically unusable multiple as not meaningful.
- For enterprise-value multiple m, implied EV = m × the subject's matched operating metric. Implied common equity = implied EV − D − Pr − MI + C using subject amounts. Equivalently, a common-equity multiple times its matched metric produces equity directly. Price per share = implied common equity/Nₛ, with Nₛ the subject's current dilution-adjusted shares on the same equity basis. Reconcile any option or convertibles adjustment separately.

## Worked example

All balances are in $m. Three peers have (market cap, debt, excess cash, LTM EBITDA) of (210, 70, 10, 30), (340, 120, 20, 40), and (400, 130, 30, 50). With no preferred or minority claims, EVs are $270m, $440m and $500m, giving 9×, 11× and 10×. The 10× median on subject EBITDA of $35m gives EV of $350m. Subtract $80m debt and add $15m excess cash to get $285m of common equity, or $14.25 on 20m shares.

## Pitfalls

- Multiplying an EV multiple by net income or interpreting EV as equity.
- Comparing forward peer EBITDA with the subject's trailing metric.
- Including negative EBITDA multiples in the median as though they ranked normally.
- Counting lease liabilities on one side of the comparison without aligning EBITDA's lease expense.
- Dividing by weighted-average historical EPS shares when the bridge uses current fully diluted economics.

## Deliver and verify

Show a peer table with inclusion rationale, quote and fiscal dates, capitalization components, metric basis, multiples and exclusions. Show formulas separately, then median and range (or specified percentiles and estimator), subject metric, implied EV/equity, bridge items and per-share values at each selected multiple. Label thin samples and show the effect of a material peer exclusion.

1. Tie each EV bridge and multiple back to dated inputs and recompute the median of the valid rows.
2. Verify numerator and denominator match claimholders, periods and accounting treatment.
3. Reconcile the subject equity bridge and share-count basis so claims are counted once.
