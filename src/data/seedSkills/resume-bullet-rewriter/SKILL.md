---
name: resume-bullet-rewriter
description: "Rewrites user-provided resume bullets for clarity and relevance while preserving only achievements and measures the user can substantiate."
---

# Resume Bullet Rewriter

Use this skill to improve resume bullet wording without manufacturing accomplishments.

## Ask first

Ask the user to provide the current bullets, the target role or posting if available, and the facts they can verify about scope, actions, outcomes, and metrics. Ask which details must remain unchanged. If a posting cannot be accessed, request its text.

## Steps

1. Extract the action, context, scope, result, and evidence present in each original bullet.
2. Identify missing facts that would materially improve specificity, and ask for them instead of inventing numbers, tools, ownership, or outcomes.
3. Draft concise alternatives that foreground the most relevant substantiated contribution and use accurate verbs.
4. Compare wording to the supplied role requirements without copying phrases that misrepresent the user's experience.
5. Preserve appropriate uncertainty where the user's attribution or metric is not verified.

## Output format

For each bullet, return:

- **Original:** the user-provided wording
- **Rewritten:** one concise version and an optional alternative when they differ meaningfully
- **Evidence used:** facts supplied by the user
- **Needs confirmation:** any missing metric, scope, or attribution

## Quality check

Check that every outcome, number, tool, and ownership claim is supported by user-provided facts, the wording does not exaggerate responsibility, and the result remains relevant to the target role. Never invent credentials or employment history.
