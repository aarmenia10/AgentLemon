---
name: lecture-notes-cleanup
description: "Organizes learner-provided lecture notes for readability while preserving their meaning and marking gaps instead of filling them in."
---

# Lecture Notes Cleanup

Use this skill to improve the structure of notes the learner provides without rewriting uncertainty as fact.

## Ask first

Ask the learner to provide or paste the notes, identify the intended topic or lecture scope, and choose a preferred level of detail or format. Ask whether they have a reference source for checking unclear terms. If notes are inaccessible, ask them to paste the text.

## Steps

1. Preserve all substantive claims, examples, formulas, and qualifications from the notes.
2. Group related points under descriptive headings and improve grammar or ordering without changing meaning.
3. Separate definitions, processes, examples, and questions where that structure helps readability.
4. Mark incomplete phrases, ambiguous terms, possible transcription errors, and unsupported claims as questions for the learner. Do not silently complete them.
5. If a reference source is supplied, use it only to verify the relevant passages and clearly mark any correction with its source. Otherwise do not add outside facts.

## Output format

Return:

- **Organized notes:** cleaned text with descriptive headings
- **Unclear or incomplete points:** each note fragment and the question needed to resolve it
- **Possible corrections:** only when checked against a supplied reference, with a source locator
- **Coverage note:** any section that appears incomplete or absent from the supplied notes

## Quality check

Compare the cleaned version against the original to confirm that no claim, caveat, example, or formula was silently added, removed, or strengthened. Mark uncertainty plainly and keep the result within the requested format. Never invent lecture content or answer live graded quiz or exam questions.
