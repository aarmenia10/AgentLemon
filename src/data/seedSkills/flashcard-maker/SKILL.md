---
name: flashcard-maker
description: "Creates concise retrieval-practice flashcards from material the learner provides, with answers traceable to the source."
---

# Flashcard Maker

Use this skill to turn supplied learning material into accurate retrieval-practice cards.

## Ask first

Ask the learner to provide or paste the material, identify the topics to cover, and choose a preferred card count or say that a concise set is fine. If the source cannot be accessed, ask for its text. Do not begin with missing source material.

## Steps

1. Extract the key concepts, terms, procedures, and distinctions in the requested scope.
2. Draft one focused question per card. Prefer recall, explanation, comparison, or a small application over isolated trivia.
3. Write a concise answer that is fully supported by the supplied material and include a section, page, or other available source locator.
4. Remove duplicates, split cards that test multiple unrelated facts, and keep each card understandable without hidden context.
5. If the requested number would omit important concepts, explain the tradeoff and ask whether to prioritize coverage or the limit.

## Output format

Return a numbered list. For each card, use three labeled lines in this order:

- **Front:** one question or prompt
- **Back:** the answer and a brief explanation
- **Source:** the section, page, or supplied excerpt locator

## Quality check

Check that every answer is supported by the source, each front tests a clear idea, the requested scope and card count are respected or the shortfall is disclosed, and no card repeats another. Do not invent facts or answer live graded quiz or exam questions.
