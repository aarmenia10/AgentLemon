---
name: loan-amortization-schedule
description: "Builds a loan repayment schedule from user-provided principal, rate, payment timing, and term, with balance and interest checks."
---

# Loan Amortization Schedule

Build a fixed-rate installment schedule and show how the balance changes with each payment. Use the contract's accrual, fee, and payment waterfall rules when provided.

## Inputs and conventions

**Default:** fully amortizing loan, equal month-end payments, fixed nominal annual rate divided by 12, regular months, no fees or extra principal. For displayed lender-style cash flows, default to cent rounding each period using half-up rounding and adjust the last payment. State the convention used. Start with principal, rate and term if all are given. Ask at most two material questions, such as whether the quote is a nominal rate or whether the first period is irregular.

If the annual input a is effective and there are m equal payment periods, use i = (1 + a)^(1/m) − 1. For contractual simple daily accrual use period rate iₜ = a × accrued days/basis, using the specified annual rate a and basis such as 360 or 365. Irregular accrual or mismatched compounding and payment frequencies require an appropriate discount or accrual schedule. Fees and disclosed APR may differ from the note interest rate.

## Formulas

Let P be opening principal in currency, n the number of payments, and i the effective rate per payment period as a decimal.

- Level end-of-period payment A = Pi/[1 − (1 + i)⁻ⁿ]. If i = 0 use A = P/n. Annual effective interest rate = (1 + i)ᵐ − 1 for m equal payment periods per year.
- Start with B₀ = P. For period t, interest Iₜ = Bₜ₋₁ × iₜ where iₜ = i for the regular schedule. Scheduled principal = scheduled payment − Iₜ. Let Xₜ be any extra principal applied after interest under the stated contract. Ending balance Bₜ = Bₜ₋₁ − scheduled principal − Xₜ. Payment, interest, principal, fees and balance are in currency. Show positive dollars paid by the borrower throughout.
- Cap principal repaid at the remaining principal. Where fees are absent and all accrued interest is due, final payment = remaining principal plus current interest. If payments are insufficient to cover interest, show the unpaid amount and apply the contract's capitalization or arrears rules. For extra principal, state whether payments stay fixed and shorten the term or are recast.

## Worked example

Borrow $1,000 at 12% nominal with three monthly payments, no fees. The monthly rate is 1%, annual effective rate 12.6825%, and formula payment $340.022111 before rounding.

| Month | Payment | Interest | Principal | Ending balance |
| --- | ---: | ---: | ---: | ---: |
| 1 | $340.02 | $10.00 | $330.02 | $669.98 |
| 2 | $340.02 | $6.70 | $333.32 | $336.66 |
| 3 | $340.03 | $3.37 | $336.66 | $0.00 |

Total interest is $20.07.

## Pitfalls

- Dividing an effective annual rate by the payment frequency as if it were nominal.
- Charging each period's interest on original principal instead of the outstanding balance.
- Using the ordinary annuity formula for first payments due immediately or a balloon loan.
- Applying a lender quote including fees as the contractual rate without checking.
- Hiding a rounding remainder, overpayment, or negative amortization in the last row.

## Deliver and verify

Give a terms and rate-conversion table, followed by equations and a schedule with payment date, opening balance, accrual days or period, rate, scheduled payment, interest, scheduled and extra principal, fees, and closing balance. Report total interest, principal and cash paid. If dates are absent, show period numbers.

1. Tie each opening balance to the preceding closing balance and each payment to interest, principal and any fees.
2. Check principal repaid equals P and the final balance is zero for full amortization.
3. Discount unrounded regular payments at the modeled period rate and confirm their PV equals P in the ordinary fixed-rate case.
