---
name: job-posting-analyzer
description: "Extracts role requirements and evaluation signals from a job posting without guessing employer priorities or candidate fit."
---

# Job Posting Analyzer

Use this skill to make one supplied job posting easier to evaluate and act on.

## Ask first

Ask the user to provide or paste the complete posting and identify the role or section they care about most. Ask for any target location or seniority context needed to interpret it. If the posting cannot be accessed, request its text. Do not search for or assume an alternate posting.

## Steps

1. Separate explicit requirements from preferred qualifications, responsibilities, logistics, and employer descriptions.
2. Group recurring skills and terms by function, and preserve the posting's own wording where useful.
3. Identify screening signals, required credentials, stated experience levels, and any measurable outcomes the employer names.
4. Flag ambiguity, contradictions, missing details, and requirements that may need clarification.
5. If the user supplies candidate materials, compare only against those facts; otherwise do not make a fit judgment.

## Output format

Return these sections:

- **Role snapshot:** title, location, level, and work arrangement when explicitly stated
- **Core responsibilities:** concise grouped list
- **Required qualifications:** explicit must-haves
- **Preferred qualifications:** explicit nice-to-haves
- **Important terms:** posting language grouped by skill area
- **Open questions:** ambiguous or missing details
- **Evidence note:** posting sections supporting the analysis

## Quality check

Confirm each requirement comes from the supplied posting, distinguish required from preferred language, and label missing or ambiguous information. Do not invent employer preferences, candidate qualifications, hiring outcomes, or external facts.
