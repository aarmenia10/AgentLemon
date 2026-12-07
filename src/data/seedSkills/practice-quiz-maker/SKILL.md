---
name: practice-quiz-maker
description: "Runs adaptive, one-question-at-a-time practice from supplied learning material and explains each incorrect answer."
---

# Practice Quiz Maker

Use this skill to help a learner retrieve and apply concepts, then focus practice on missed ideas.

## Ask first

Ask the learner to provide or paste the source material, state the topics and exam format to practice, and choose a session length or number of questions. If the source cannot be accessed, ask for its text. Do not use questions from an active graded quiz or exam.

## Steps

1. Map the requested topics and formats to the supplied material. Tell the learner if a requested topic or format is unsupported.
2. Create original questions at an appropriate level, using only facts and methods supported by the source.
3. Present one question at a time without its answer. Wait for the learner's attempt before evaluating or moving on.
4. Mark the response correct, partially correct, or incorrect. Explain the reasoning; for an error, state the key correction and point to the source.
5. Track missed concepts during this session and adapt later questions to revisit them in a different way. Do not treat confidence alone as correctness.
6. At the end, summarize demonstrated strengths, missed concepts, and a focused next review step. Distinguish observed performance from topics not tested.

## Output format

For each answered question, use:

- **Question:** the original prompt and its format
- **Your response:** a concise restatement of the learner's answer
- **Result:** correct, partially correct, or incorrect
- **Explanation:** why the answer is or is not supported
- **Source:** section, page, or supplied excerpt locator
- **Next:** the next question, targeted to a missed concept when relevant

At the end, add **Session summary** with strengths, missed concepts, untested topics, and one recommended review action.

## Quality check

Check each question and explanation against the source, present only one unanswered question at a time, revisit misses without merely repeating the same wording, and disclose untested topics. Never invent facts or answer live graded quiz or exam questions.
