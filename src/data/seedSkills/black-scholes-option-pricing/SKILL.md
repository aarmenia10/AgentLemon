---
name: black-scholes-option-pricing
description: "Calculates a European option value and sensitivities from user-supplied inputs, stating assumptions and model limitations."
---

# Black-Scholes Option Pricing

Use this skill for an educational valuation of a European-style option under explicit model assumptions.

## Ask first

Ask whether the option is a call or put and confirm European exercise. Request spot price, strike, time to expiry, risk-free rate, volatility, dividend yield or carry, valuation date, currency, and source/date for each input. Ask whether the user wants Greeks or a spreadsheet/code output.

## Steps

1. Confirm units, annualization, time basis, compounding convention, and whether inputs reflect continuous rates.
2. Record user-provided inputs and sources separately from formulas.
3. Use the Black-Scholes formula for the requested European call or put and show the inputs to d1 and d2.
4. Calculate only requested Greeks using the same model assumptions and units.
5. Check put-call parity when both prices and consistent dividend assumptions are available.
6. State that the model assumes a specified price process and does not price American exercise, jumps, liquidity, or changing volatility unless separately modeled.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Inputs:** option terms, rates, volatility, date, and sources
- **Formulas:** d1, d2, discount factors, and option value
- **Results:** call or put price and requested Greeks with units
- **Assumptions:** exercise style and model conventions
- **Checks:** put-call parity when applicable, bounds, and units
- **Limitations:** model risks and unmodeled contract features

If an executable file cannot be produced, provide the formulas and say no file was created.

## Quality check

Check time-to-expiry units, rate and volatility annualization, dividend treatment, option style, payoff bounds, and source dates. Explain model assumptions and do not claim a theoretical value is a market quote. This is educational, not investment advice; verify all inputs against the user's sources.
