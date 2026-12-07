---
name: mistake-log-review
description: "Reviews a learner's recorded mistakes to identify evidence-backed error patterns and select one focused next practice step."
---

# Mistake Log Review

Use this skill to turn a learner's own error log into targeted study actions.

## Ask first

Ask the learner to provide or paste the mistake log, the relevant learning material, and the assessment scope or goal. Ask whether any entries are incomplete or uncertain. If the material is inaccessible, ask for its text; do not infer missing questions or answers.

## Steps

1. For each entry, identify the recorded prompt or concept, the learner's response, the correction if available, and any stated reason for the error.
2. Compare entries against the supplied source and group only repeated, evidenced patterns, such as a definition mix-up, missed condition, calculation step, or unsupported inference.
3. Distinguish a confirmed pattern from a one-off error, incomplete record, or guess about the learner's reasoning.
4. Rank patterns by recurrence and relevance to the learner's stated scope, not by assumed exam weighting.
5. Recommend one specific practice action for the highest-priority pattern and a way the learner can check improvement.

## Output format

Return these sections in order:

- **Log reviewed:** entries and source scope available
- **Patterns:** pattern; supporting entry references; source-grounded correction; confidence as confirmed or tentative
- **One-off or unclear entries:** what cannot yet be classified and why
- **Priority order:** ranking based on observed recurrence and stated scope
- **Next practice step:** one focused activity and how to check it

## Quality check

Ensure every claimed pattern cites learner-provided entries, corrections agree with the supplied source, and uncertainty is visible. Do not diagnose the learner or infer motivation from mistakes. Never invent log entries or answer live graded quiz or exam questions.
