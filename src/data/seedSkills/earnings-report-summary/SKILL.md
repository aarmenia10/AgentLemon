---
name: earnings-report-summary
description: "Summarizes a specified company's earnings release and filing using dated sources, separating reported results from interpretation."
---

# Earnings Report Summary

Use this skill to explain one specified earnings period using sources the user can verify.

## Ask first

Ask for the company identifier, fiscal quarter or period, and whether the user wants a particular earnings release, filing, or call transcript. Ask which topics matter most. If current web research is available, retrieve dated primary company filings or releases; otherwise ask the user to paste the source text or values.

## Steps

1. Confirm the fiscal period, publication date, currency, and whether figures are GAAP, non-GAAP, or company-defined.
2. Use current web sources with publication dates when browsing is available. Prefer the company's filing and release; identify secondary analysis separately.
3. Extract reported revenue, earnings, cash flow, guidance, segments, and material risks only when present in the source.
4. Compare with prior periods or expectations only when the comparison values and basis are sourced. Distinguish company guidance from analyst estimates and reported actuals.
5. Separate facts from explanations, management commentary, and your own arithmetic. Cite or link each substantive claim.
6. Note missing transcript sections, changed accounting definitions, restatements, or inconsistent figures.

## Output format

Return:

- **Company and period:** reporting period, release date, and currency
- **Headline results:** metric, reported value, comparison basis, source, and date
- **Guidance and outlook:** company statements and explicit caveats
- **Segments and drivers:** sourced figures and management explanations
- **Cash flow and balance sheet:** relevant reported measures
- **Risks and open questions:** sourced disclosures and unresolved items
- **Source list:** primary and secondary sources with dates
- **Educational note:** not investment advice

## Quality check

Check each number against a dated source, preserve GAAP and non-GAAP distinctions, use like-for-like periods, and label interpretation. Earnings analysis is educational, not investment advice; users should check numbers against their own sources. Do not invent expectations, guidance, or causes.
