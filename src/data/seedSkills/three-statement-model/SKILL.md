---
name: three-statement-model
description: "Builds an integrated income statement, balance sheet, and cash flow model from user-provided financials and assumptions."
---

# Three-Statement Model

Build an integrated income statement, balance sheet and indirect cash flow forecast from a historical close and stated operating assumptions.

## Inputs and conventions

**Default:** annual nominal currency, positive income statement expenses and balance sheet balances, signed cash flow inflows and outflows, indirect operating cash flow, and interest on opening debt to avoid circular financing. Use the same reporting basis and fiscal year-end across schedules. No discounting applies. For a partial year, state each timing or accrual basis and use the debt contract's actual rate convention. Start with available statements and link what ties. Ask at most two material questions, such as for a missing opening balance sheet or a financing rule that changes the forecast.

Tie the historical opening close before projecting. Forecast operations, build working-capital, fixed-asset and debt schedules, then flow net income into cash and retained earnings. Declare any cash minimum and revolver or equity funding rule. Flag a shortfall if none is supplied. Use schedules for material leases, deferred taxes, stock compensation and other noncash or financing items.

## Formulas

Each account below is a currency amount unless specified. t denotes a forecast period and changes in balances mean closing minus opening. τ is a decimal tax rate. Tₚ is days in the period when using turnover-day drivers.

- Revenue = prior revenue × (1 + decimal growth) or volume × net price per unit. EBITDA = revenue − COGS − operating expenses excluding depreciation and amortization (D&A). EBIT = EBITDA − D&A. Pretax income = EBIT − net interest + other pretax income. Net income = pretax income − tax expense. In a simple profitable case, tax expense = taxable income × τ. Model loss carryforwards and deferred-versus-cash taxes explicitly if relevant.
- Accounts receivable (AR) = revenue × days sales outstanding/Tₚ. Inventory = cost of goods sold (COGS) × days inventory outstanding/Tₚ. Accounts payable (AP) = eligible purchases × days payable outstanding/Tₚ, or use COGS as a labeled proxy. Operating NWC = operating current assets excluding cash − operating current liabilities excluding debt.
- Net fixed assets (PP&E) close = PP&E open + capital expenditure − depreciation − net book value of disposals, plus other separately modeled movements. Debt close = debt open + draws + noncash interest added − principal repaid. Retained earnings close = retained earnings open + net income − dividends, plus any explicitly modeled direct adjustments.
- Cash from operations (CFO) = net income + D&A + other noncash adjustments − change in operating NWC excluding noncash movements. Cash from investing (CFI) includes −capital expenditure and +asset sale proceeds. Cash from financing (CFF) = +cash debt draws − principal repaid + equity raised − dividends − buybacks for these items. Cash close = cash open + CFO + CFI + CFF + separately identified FX effect on cash. Classify interest, dividends and taxes under the user's accounting basis.
- Total assets = total liabilities + equity. Link ending cash directly from the cash flow statement.

## Worked example

In $m, open with cash 10, AR 10, inventory 12 and PP&E 40, funded by AP 8, debt 25, contributed equity 25 and retained earnings 14. Revenue rises from 100 to 110. COGS 66, cash operating expenses 22 and D&A 5 give EBIT 17. Interest 2 and 20% tax give tax 3 and net income 12. AR 11, inventory 14 and AP 9 imply a 2 increase in operating NWC, so CFO is 15. CapEx 8, debt repayment 3 and dividends 2 give CFI −8, CFF −5 and ending cash 12. Ending PP&E is 43, debt 22, and retained earnings 24. Ending assets and liabilities plus equity each equal 80.

## Pitfalls

- Plugging cash or equity to balance instead of linking a roll-forward.
- Using the wrong sign on an increase in inventory or treating debt as operating working capital.
- Expensing capital expenditure while also depreciating capitalized property.
- Counting debt repayment as interest or allowing a revolver and cash sweep to create an unresolved loop.
- Treating noncash acquisitions, FX effects or write-offs as operating cash movement.

## Deliver and verify

Separate historical inputs and dated assumptions from formula schedules. Show annual historical and forecast columns, full subtotals, linked working-capital, PP&E, debt, interest, tax and equity schedules as material, and a checks row by year. Flag any shortfall or unmodeled line.

1. Confirm assets minus liabilities and equity equals zero every period.
2. Reconcile the change in cash to CFO + CFI + CFF and any separately disclosed FX effect.
3. Tie retained earnings, debt and PP&E changes to their schedules and trace net income into CFO and equity.
4. Check forecast drivers recover their assumed margins, days and rates from the projected accounts.
