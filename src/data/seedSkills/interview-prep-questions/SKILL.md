---
name: interview-prep-questions
description: "Builds a role-specific interview question set from a supplied job posting and the user's verified experience."
---

# Interview Prep Questions

Use this skill to help a user prepare for a specific interview with original practice questions.

## Ask first

Ask for the job posting or role description, the interview type and level if known, and the user's relevant experience or resume facts. Ask which topics feel most challenging. If the posting cannot be accessed, request its text; do not assume company or interviewer details.

## Steps

1. Extract the posting's explicit responsibilities and requirements.
2. Create original questions covering role-relevant skills, behavioral examples, and any interview format the user named.
3. For each question, note what evidence or experience a strong answer could draw on, without inventing the user's story.
4. Include a short preparation prompt for the user to build an answer from their own facts.
5. Add questions the user can ask the employer only when they are grounded in the posting or user-provided context.

## Output format

Return sections in this order:

- **Interview context:** role and format, with unknown details stated
- **Role themes:** requirements used to shape questions
- **Practice questions:** numbered questions grouped by theme
- **Answer preparation:** evidence the user may draw on and a prompt to structure each response
- **Questions for the employer:** relevant questions or a note that more context is needed
- **Practice next step:** offer to ask one question at a time and give feedback on the user's answer

## Quality check

Ensure every role-specific question maps to the supplied posting or the user's stated experience, distinguish suggestions from known interview facts, and avoid writing fabricated personal stories. Do not promise hiring outcomes.
