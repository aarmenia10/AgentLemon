---
name: sensitivity-and-scenario-tables
description: "Creates formula-driven sensitivity and scenario tables from a supplied model, with inputs separate from formulas and explicit sanity checks."
---

# Sensitivity and Scenario Tables

Use this skill to show how user-selected assumptions affect outputs in an existing model.

## Ask first

Ask the user to provide the model or paste its formulas and base-case outputs, identify the output to test, select the input assumptions and ranges, and specify units. Ask whether scenarios should be independent or combined. If the model or formulas cannot be inspected, request the relevant text or data.

## Steps

1. Record the base case and identify which formulas connect selected inputs to the target output.
2. Keep assumption inputs separate from formulas. Do not change the model's underlying equations without the user's approval.
3. Build one-variable sensitivities for each selected driver and a two-variable table for the most important pair when useful.
4. Define combined upside, base, and downside scenarios only from ranges or assumptions the user supplied.
5. Verify the base case ties to the original model and check directional behavior, units, ranges, and formula references.
6. Explain when interactions, thresholds, or nonlinear formulas make a simple sensitivity incomplete.

## Output format

Return:

- **Model and output reviewed:** exact supplied model sections
- **Inputs varied:** assumption, base value, range, units, and source
- **Sensitivity tables:** clearly labeled rows, columns, and resulting output values
- **Scenarios:** user-approved combined assumptions and results, if requested
- **Sanity checks:** base-case tie-out, formula links, units, and direction
- **Limitations:** unmodeled interactions or missing data

If a spreadsheet or code file cannot be produced, provide the table structure and formulas and state that no executable file was created.

## Quality check

Confirm the base case matches the supplied model, every changed input is user-selected, formulas remain intact, table units are labeled, and output changes behave consistently with the model's logic. This is educational, not investment advice; all values must be checked against the user's sources.
