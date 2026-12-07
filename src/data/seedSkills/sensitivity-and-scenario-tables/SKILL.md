---
name: sensitivity-and-scenario-tables
description: "Creates formula-driven sensitivity and scenario tables from a supplied model, with inputs separate from formulas and explicit sanity checks."
---

# Sensitivity and Scenario Tables

Vary inputs to the supplied model and show how the chosen output responds. Use one-at-a-time changes to isolate drivers, two-way grids to expose interactions, and joint scenarios to represent internally consistent cases.

## Inputs and conventions

**Default:** retain the model's timing, compounding, day count, currency scale and sign conventions. Place the base assumption on each axis, start with one-at-a-time changes, and use two-way grids only for distinct inputs. Use the model as supplied, including formula links. If no range is given, show the base and label any illustrative perturbation explicitly, such as ±100 bp on an unconstrained rate or ±10% relative on positive volume. Keep unapproved illustrative ranges separate from user-defined scenarios. Ask at most two material questions, such as which output to test or which model formula is inaccessible.

Enter a proportional 10% change as multiplying by 1.10, and a +100 bp change as adding 0.01 to a decimal rate. One percentage point is 100 bp. Preserve periodic versus annual rate units and recompute all dependent cells. Disable or label invalid combinations such as a discount rate at or below perpetual growth. Preserve joint assumptions like capacity, margins and funding.

## Formulas

Let x⁰ be the base vector of input values in their original units, and y₀ = f(x⁰), where f is the supplied model and y₀ has its output units.

- One-way value yᵢ(a) = f(x⁰ with driver i replaced by a), where a has driver i's units. A local slope from symmetric bumps is [yᵢ(xᵢ⁰ + h) − yᵢ(xᵢ⁰ − h)]/(2h), with h > 0 in driver units and slope in output units per driver unit. Use only if both runs are valid and label the bump size.
- Two-way value yᵢⱼ(a,b) = f(x⁰ with i set to a and j set to b), where b has driver j's units. Interaction at a,b = yᵢⱼ(a,b) − yᵢ(a) − yⱼ(b) + y₀, in output units.
- For a scenario with a coherent full input vector xˢ, result yₛ = f(xˢ). Absolute delta = yₛ − y₀ in output units. For a meaningful positive base, relative delta = (yₛ − y₀)/y₀ as a decimal. If the output is itself a rate, show its absolute delta in percentage points or bp. For a zero or negative base, use the absolute delta by default.

## Worked example

Monthly profit = (price − $12 unit cost) × units − $1,000 fixed costs. Base price is $20 and base volume 200, yielding $600. The joint +$2 and +20 units scenario gives $1,200. The one-way results are $1,000 and $760, so interaction is $40.

| Units / price | $18 | $20 | $22 |
| --- | ---: | ---: | ---: |
| 180 | $80 | $440 | $800 |
| 200 | $200 | $600 | $1,000 |
| 220 | $320 | $760 | $1,200 |

## Pitfalls

- Typing model outputs over formulas or leaving input overrides active between runs.
- Confusing a relative percentage shock with a percentage-point change.
- Adding one-way effects when there are interactions, thresholds or conditional rules.
- Varying a calculated output and its upstream assumption as though they were independent.
- Labeling invalid or failed model runs as zero, or calling unweighted scenarios probabilities.

## Deliver and verify

Give an assumptions table with driver, base, tested values, units, and provenance. Show the base formula or model mapping separately, and provide one-way tables (driver, input, result, delta), two-way grid with labeled axes, and a scenario table (name, changed assumptions, result, delta, check status). Identify infeasible cells explicitly.

1. Verify the base cell ties to the original model and each base-axis slice reproduces the corresponding one-way table.
2. Recompute a corner independently and tie its interaction to the corresponding one-way results.
3. Check stated feasibility and directional expectations. Explain actual reversals or discontinuities from the model.
