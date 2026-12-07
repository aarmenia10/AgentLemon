---
name: loan-amortization-schedule
description: "Builds a loan repayment schedule from user-provided principal, rate, payment timing, and term, with balance and interest checks."
---

# Loan Amortization Schedule

Use this skill to model scheduled loan payments from explicit contract terms.

## Ask first

Ask for principal, currency, annual or periodic interest rate, rate type, compounding and payment frequencies, term, first payment date, payment timing, and any fees or balloon payment. Ask whether payments are fixed or variable. If terms are missing, request the contract details or paste the relevant clauses.

## Steps

1. Normalize the rate and payment periods without changing the contract's stated convention.
2. Separate loan terms and any user-approved assumptions from formulas.
3. Calculate each period's opening balance, interest, payment, principal reduction, and closing balance.
4. Account for irregular first or final periods, extra payments, fees, and variable-rate changes only when the user supplies their rules.
5. Summarize total payments and interest over the modeled period, distinguishing principal from fees.
6. Check that the schedule reaches the expected ending balance and reconcile total principal paid to the original balance, adjusted for any balloon or remaining amount.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Loan inputs:** terms, dates, rate convention, and source
- **Payment schedule:** date, opening balance, payment, interest, principal, fees, and closing balance
- **Summary:** scheduled payment, total principal, total interest, fees, and ending balance
- **Assumptions:** timing or contract details the user approved
- **Sanity checks:** balance roll-forward and payment reconciliation
- **Limitations:** variable terms or fees not included

If a file or code cannot be created, show the formula and schedule structure and say no executable file was produced.

## Quality check

Verify rate conversion, compounding, payment frequency, dates, fee treatment, and balance roll-forward against the supplied terms. Do not infer a lender's fees or promise a payoff amount. This is educational, not investment advice; check every number against the user's loan documents.
