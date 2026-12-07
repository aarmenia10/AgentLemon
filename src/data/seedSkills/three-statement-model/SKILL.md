---
name: three-statement-model
description: "Builds an integrated income statement, balance sheet, and cash flow model from user-provided financials and assumptions."
---

# Three-Statement Model

Use this skill to create an educational, integrated financial model from sources the user provides.

## Ask first

Ask for historical financial statements, the forecast horizon, currency and units, reporting periods, operating assumptions, and any required accounting conventions. Ask the user to provide the source files or paste the relevant data if they cannot be inspected. Clarify whether the user wants a spreadsheet or runnable code.

## Steps

1. Separate user inputs and assumptions from formulas. Record the source and date for every historical value and material assumption.
2. Build the income statement from operating drivers and link net income into the cash flow statement and retained earnings.
3. Build the cash flow statement with non-cash adjustments, working-capital changes, investing activity, and financing activity; link ending cash to the balance sheet.
4. Build the balance sheet and explicit supporting schedules for debt, fixed assets, and working capital where required by the supplied data.
5. Add formula-driven balance checks, cash roll-forward checks, and sign/unit checks. Keep unresolved accounting choices visible.
6. If spreadsheet or code generation is unavailable, ask the user to provide a usable environment or return a clearly labeled formula specification instead of claiming a working model file.

## Output format

Deliver a spreadsheet or runnable code when the available capability supports it, with:

- **Inputs:** historical statements and assumptions separated from formulas
- **Model:** linked income statement, balance sheet, and cash flow statement
- **Assumptions:** source, date, unit, and rationale for each forecast driver
- **Checks:** balance sheet, cash roll-forward, units, and formula integrity
- **Limitations:** missing source data, unmodeled schedules, and accounting decisions

## Quality check

Verify cross-statement links, balance sheet equality, cash movement, sign conventions, units, forecast periods, and source traceability. If a check cannot be run, mark it not run. This model is educational, not investment advice; the user must verify all numbers against their own sources.
