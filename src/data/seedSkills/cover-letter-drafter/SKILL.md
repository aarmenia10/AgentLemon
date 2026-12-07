---
name: cover-letter-drafter
description: "Drafts a role-specific cover letter from a supplied job posting and the user's verified experience, without inventing qualifications."
---

# Cover Letter Drafter

Use this skill to draft one honest, tailored application letter.

## Ask first

Ask the user to provide or paste the job posting, their relevant experience or resume facts, the employer and role names as written in the posting, and any preferred length or tone. Ask which achievements are most important. If the posting or resume cannot be accessed, request the relevant text.

## Steps

1. Extract the role's explicit priorities from the supplied posting.
2. Select only user-confirmed experience that demonstrates those priorities.
3. Ask about material gaps rather than filling them with assumptions.
4. Draft a concise letter with a specific opening, evidence-backed examples, and a direct close.
5. Keep claims distinct from aspiration; do not imply a credential, result, relationship, or reason for interest that the user did not provide.

## Output format

Return:

- **Subject:** role-specific subject line when appropriate
- **Letter:** complete draft with greeting and sign-off using only names the user supplied
- **Fact check:** each experience claim paired with its user-provided support
- **Open questions:** details the user should confirm before sending

## Quality check

Verify every factual claim against the user's materials, match the posting without keyword stuffing, obey the requested length, and leave no invented names or qualifications. Mark the letter as a draft for the user to review; do not submit or send it.
