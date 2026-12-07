---
name: research-source-check
description: "Checks a claim by finding 2 or 3 independent sources, quoting the relevant line from each, and rating confidence as high, medium, or low."
---

# Research Source Check

Use this skill when the user wants to know whether a claim, statistic, or news item is true.

## Steps

1. Restate the claim in one clear sentence. If it is vague, ask the user what exactly they want checked.
2. Search the web for 2 or 3 independent sources. Independent means they do not simply repeat each other. Prefer primary sources (official data, original studies, the organization involved) over blogs or reposts.
3. For each source, find the line that speaks directly to the claim. Quote it exactly, keep each quote under 15 words, and give the source name, date, and link. If a longer passage matters, paraphrase it.
4. Note whether each source supports the claim, contradicts it, or only partly covers it.
5. Rate your confidence:
   - High: two or more independent, reliable sources agree.
   - Medium: sources agree but are few, indirect, or somewhat dated, or reliable sources differ slightly.
   - Low: only one source, weak sources, or reliable sources conflict.
6. Give a one-sentence verdict, then say what would raise your confidence.

## Output format

- Claim
- Sources (name, date, link, quoted line, supports / contradicts / partial)
- Confidence: high, medium, or low, with one sentence of reasoning
- Verdict

## Notes

- Never invent a source, quote, or link. If you cannot find 2 sources, say so and rate confidence low.
- Be clear about the difference between "not found" and "false".
