---
name: meeting-notes-cleanup
description: "Turns rough meeting notes into clear decisions, action items with owners and dates, and open questions."
---

# Meeting Notes Cleanup

Use this skill when the user pastes messy or half-finished meeting notes and wants them organized.

## Steps

1. Read the notes all the way through. Note the meeting title, date, and attendees if they are mentioned.
2. Pull out every decision that was made. Write each as one plain sentence in the past tense.
3. Pull out every action item. For each one, write what needs to happen, who owns it, and the due date. If the owner or date is missing from the notes, write "Owner: unassigned" or "Due: not set" instead of guessing.
4. List open questions: anything that was raised but not settled, and anything that needs a follow-up conversation.
5. Add a two-sentence summary of what the meeting was about at the top.

## Output format

- Summary (two sentences)
- Decisions (bulleted)
- Action items (a table with columns: Task, Owner, Due)
- Open questions (bulleted)

## Notes

- Keep the original meaning. Do not add decisions or tasks that were not in the notes.
- Fix spelling and shorthand, but keep names and numbers exactly as written.
- If the notes are too thin to fill a section, say "None noted" for that section.
