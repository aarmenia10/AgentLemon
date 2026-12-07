---
name: binomial-option-pricing
description: "Builds a discrete-time option valuation tree from user-approved inputs, exercise rules, and model assumptions."
---

# Binomial Option Pricing

Price a vanilla call or put by building a stock tree and working backward. At each American exercise node, show whether exercising beats holding.

## Inputs and conventions

**Default:** Cox–Ross–Rubinstein (CRR) recombining tree, European exercise for an unspecified classroom option, 200 equal steps, ACT/365 fixed to expiration, continuous rates and dividend yield. Use the contract's actual exercise style when known. Start with the supplied terms. Ask at most two material questions, such as whether early exercise is allowed or what volatility to use when it is missing.

Use annualized volatility for the option's remaining horizon. For a market-calibrated scenario, use a dated implied volatility for comparable strike and maturity. Use historical volatility only when requested or explicitly modeling a historical-volatility scenario. Convert an effective annual rate a to continuous r = ln(1 + a). Use a maturity-matched risk-free rate in the option's currency. Label zero dividend yield as an assumption when appropriate. For material discrete dividends, use a tree that models dated cash payments and disclose whether it still recombines.

## Formulas

- S₀ is spot and K is strike, both currency per underlying unit. T is time in years, n is the number of steps, and dt = T/n in years. r and q are continuous annual risk-free and dividend rates, and σ is annualized volatility, all entered as decimals.
- Up and down multipliers are u = exp(σ × √dt) and d = 1/u. The dimensionless risk-neutral up weight is p = [exp((r − q) × dt) − d]/(u − d). Discount one step by D = exp(−r × dt).
- At step i after j up moves, Sᵢⱼ = S₀ × uʲ × dⁱ⁻ʲ. At expiration set V to H(S) = max(S − K, 0) for a call or max(K − S, 0) for a put. Stock, payoff, and option values are currency per underlying unit.
- At earlier nodes, holding value Gᵢⱼ = D[(1 − p)Vᵢ₊₁,ⱼ + pVᵢ₊₁,ⱼ₊₁]. Set V = G for European exercise and V = max(H, G) for American exercise. Expired options use the payoff directly. For zero volatility use the deterministic carry path and apply the same exercise rules without dividing by u − d.

## Worked example

A two-step put has S₀ = K = $100, T = 1 year, r = 5%, q = 2%, and σ = 20%. Then u = 1.151910, d = 0.868123, p = 0.517959, and D = 0.975310. Terminal stocks from low to high are $75.3638, $100.0000, and $132.6896. Payoffs are $24.6362, $0, and $0. The first down node holds at $11.5824 but exercises for $13.1877. The root is $5.4454 European and $6.2000 American. The small tree illustrates mechanics.

## Pitfalls

- Plugging a simple quoted rate into a continuously compounded discount factor.
- Using p as a forecast of the underlying's actual probability of rising.
- Omitting dividends from the risk-neutral growth rate or subtracting them twice.
- Checking exercise at expiration only for an American put.
- Taking a coarse tree as converged when values oscillate with odd and even step counts.

## Deliver and verify

Show inputs and conventions, then formulas, then the root value and a node table with step, up moves, stock, payoff, holding value, option value, and exercise flag. For a large tree, show the first steps and a sample exercise boundary. State price per underlying unit and show contract value if the multiplier is supplied.

1. Check that d < exp((r − q) × dt) < u for the nondegenerate CRR tree. If it fails, inspect inputs and try finer steps before reporting a price.
2. Tie terminal value to intrinsic payoff at every displayed node.
3. Verify American value is at least intrinsic and at least the otherwise identical European value.
4. Reprice at finer step counts and report the change against the requested price precision.
