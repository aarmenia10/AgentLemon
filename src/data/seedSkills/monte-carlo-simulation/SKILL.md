---
name: monte-carlo-simulation
description: "Builds a reproducible Monte Carlo simulation from user-selected inputs and distributions, with assumptions, separate formulas, and validation checks."
---

# Monte Carlo Simulation

Use this skill to explore uncertainty in a user-defined model; simulation output is conditional on its assumptions.

## Ask first

Ask for the model or outcome to simulate, input variables, source values, chosen probability distributions and parameters, dependencies or correlations, number of trials, and desired output. Ask whether the user wants a spreadsheet or runnable code. If a data source is inaccessible, request its relevant text or values.

## Steps

1. Define the outcome formula, units, base case, and each uncertain input.
2. Use only user-specified or source-supported ranges, distributions, and correlations. If these are missing, ask the user or show a clearly marked assumption list for approval before simulating.
3. Keep input parameters separate from formulas and make the random seed and trial count explicit for reproducibility.
4. Implement sampling, dependency structure, output summaries, and selected percentiles in a spreadsheet or runnable code when the capability exists.
5. Check distributions against bounds, correlations for validity, deterministic base-case behavior, and whether results stabilize as trials increase.
6. Explain that simulated percentiles are conditional model outputs, not probabilities of future events unless the model assumptions justify that interpretation.

## Output format

Deliver a spreadsheet or runnable code when possible, with:

- **Model definition:** output formula and units
- **Inputs:** distribution, parameters, bounds, source, and correlation assumptions
- **Simulation:** seed, trial count, and sampling method
- **Results:** summary statistics and user-selected percentiles
- **Validation:** bounds, base case, correlation, and stability checks
- **Limitations:** assumptions and model risks

If executable output cannot be created, provide the algorithm and formulas and say no simulation was run.

## Quality check

Verify every input range and distribution, preserve dependence assumptions, test the base case and bounds, and never present simulated outcomes as guaranteed or observed. This is educational, not investment advice; the user must verify numbers against their own sources.
