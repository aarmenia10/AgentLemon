---
name: lbo-model
description: "Builds an educational leveraged buyout model from user-provided transaction, operating, financing, and exit assumptions."
---

# Leveraged Buyout Model

Model acquisition funding, debt paydown and sponsor returns from specified transaction and operating assumptions.

## Inputs and conventions

**Default:** annual year-end cash flows, stated currency scale, debt interest on opening balances, cash sweep only after minimum cash and mandatory amortization, no interim dividends unless supplied. Use the contractual day-count, reset dates, spreads, floors and principal base when given. Start with the available entry and operating inputs. Ask at most two material questions, such as the financing terms or exit assumption. Leave a missing material assumption parameterized rather than inventing leverage or an exit multiple.

Use the same EBITDA definition at entry and exit. Specify whether sources and uses are built on a cash-free, debt-free basis or from equity purchase price with legacy claims refinanced separately. Distinguish sponsor cash, seller rollover and management dilution. Compute taxes from taxable earnings and actual deductible interest, or identify supplied cash taxes used as an input. Use opening-debt interest to avoid a circular sweep calculation unless solving the circularity explicitly.

## Formulas

Money values use one currency scale, multiples are in turns, and rates are decimals per year. t is a year index.

- Entry EV = entry EBITDA × entry EV/EBITDA multiple. On an equity-purchase basis, seller equity price = entry EV − legacy debt and other senior claims + acquired excess cash and other non-operating assets. Uses = seller equity price + debt refinanced + fees + required funding at close. Sources = new debt + usable target cash applied at close + seller rollover + sponsor equity. Sponsor equity is uses less other sources. Include legacy cash and debt once in the act of funding the transaction.
- For each tranche, cash interest = opening principal × contractual annual rate × accrual year fraction on its stated basis. Pre-sweep cash = EBITDA − cash taxes − CapEx − increase in operating NWC − cash interest − other operating cash uses. Cash available for a sweep = max(0, opening cash + pre-sweep cash − mandatory principal − minimum cash), assuming no interim financing or restricted cash. Apply the contractual sweep percentage and repayment priority, capped by eligible principal.
- Ending debt = opening debt + draws + paid-in-kind interest − mandatory principal − sweep repayments. Ending cash = opening cash + pre-sweep cash + cash draws − principal repayments − distributions, after any other modeled cash items. Flag a funding shortfall when cash falls below its minimum without committed funding.
- Exit EV = exit EBITDA × exit multiple. Exit common equity proceeds = exit EV + distributable excess cash − outstanding debt − senior claims − exit fees. Use the sponsor's contractual share after any dilution or distribution waterfall. Sponsor MOIC = total sponsor proceeds divided by total sponsor contributions, a dimensionless multiple. Sponsor IRR solves Σ CFₜ/(1 + IRR)ᵗ = 0 with sponsor contributions negative and receipts positive. With one contribution and exit, IRR = MOIC^(1/H) − 1 for holding period H in years.

## Worked example

In $m, a debt-free, cash-free target costs EV $100m plus $4m fees. New debt is $60m and sponsor equity is $44m. Cash available before interest is $6m in year 1 and $8m in year 2, with no minimum cash or mandatory amortization. Interest is 10% on opening debt and the full residual is swept. Interest is $6m in both years, sweeps are $0m and $2m, and ending debt is $60m and $58m. Year 2 EBITDA is $22m and a 6× exit gives EV of $132m and sponsor proceeds of $74m. MOIC is 1.6818× and annual IRR is 29.6849%.

## Pitfalls

- Starting from entry EV and adding legacy debt repayment again when EV already funds it.
- Applying a sweep to EBITDA before cash interest, taxes, capex and working capital.
- Letting a sweep exceed outstanding debt or silently assuming new funding in a downside case.
- Double-counting mandatory amortization or treating paid-in-kind interest as a cash interest payment.
- Confusing two investors' ownership at exit or using MOIC as annual IRR.

## Deliver and verify

Show inputs and formulas first. Give a closing sources-and-uses table, operating cash flow and tranche schedules by year (opening debt, interest, mandatory principal, sweep, draws and ending debt), and a cash roll-forward. Show the exit bridge, dated sponsor contributions and receipts, MOIC and IRR. Show a sensitivity to exit multiple and EBITDA or hold period, with funding gaps visible.

1. Balance closing sources and uses and reconcile legacy debt and excess cash.
2. Tie each tranche and cash roll-forward to opening balances and enforce repayment caps and minimum cash.
3. Reconcile exit equity to sponsor proceeds and substitute the reported IRR into the sponsor NPV equation.
