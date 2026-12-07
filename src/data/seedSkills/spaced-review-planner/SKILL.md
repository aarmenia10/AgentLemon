---
name: spaced-review-planner
description: "Creates a realistic spaced-review schedule from supplied topics, a target date, and the learner's available study time."
---

# Spaced Review Planner

Use this skill to schedule repeat recall practice without pretending that one interval works for everyone.

## Ask first

Ask the learner for the topics or material to review, the target date or review period, available study days and time per session, and any dates they cannot study. If the source is inaccessible, ask for the relevant text. Ask whether they want a fixed schedule or a flexible weekly plan.

## Steps

1. List the topics and their dependencies using the supplied material. Ask the learner which topics feel least familiar if that information is missing.
2. Build review sessions that revisit topics over time, beginning with an early recall check and spacing later reviews according to the available calendar.
3. Allocate more practice to learner-identified weak topics while preserving brief checks of stronger topics.
4. Use active recall and short application tasks; specify what the learner should try before looking at notes.
5. Include a way to adjust: move a review earlier after a miss, or reduce repetition after a confident correct response.
6. Check that the schedule fits the learner's stated time and dates; disclose any overloaded week or insufficient preparation time.

## Output format

Return a table with these columns:

| Date or interval | Topic | Planned time | Recall activity | Adjustment rule |
| --- | --- | --- | --- | --- |

After the table, include **Assumptions and limits** and **How to adapt after a missed review**.

## Quality check

Confirm every topic comes from the supplied material, dates respect the learner's availability, session durations fit the stated time, and the schedule contains a practical adaptation rule. Do not guarantee retention or invent a target date. Never answer live graded quiz or exam questions.
