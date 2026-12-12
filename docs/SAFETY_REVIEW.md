# Safety review of public items

Status: approved by the owner on 2026-12-12 (README section 4). Built in steps; this file says what each step does and what is still to come.

Applies to skills, agents, councils and public stacks. Everything is free: Firebase stays on Spark, the jobs run as scheduled GitHub Actions, and the AI is a free API tier.

## The flow, when finished

1. The author makes an item public. The privacy check runs as today.
2. The browser linter (`docs/SAFETY_LINTER.md`) runs. A blocking finding stops the submission and shows the line.
3. The item is **Under review**. Everyone except admins goes through the review, first come, first served.
4. A scheduled job re-lints it, sends the text to a free model API as quoted data, and gets a fixed JSON verdict: pass, unsure or reject, with reasons.
5. Pass: approved and published at the next catalog build. Unsure: an admin decides. Reject: the author sees the reasons and what to fix, and can edit and resubmit.
6. If the model is out of quota or down, the item waits. A failure never approves anything.
7. The model can only block or flag. A clean result needs the linter and the model to agree.

## Reports and hiding (step 1, built)

- Councils, agents and skills have a Report button. One report per account per item, a confirmed email is required, and nobody reports their own item.
- `scripts/moderationWatch.ts` runs every 15 minutes (`.github/workflows/safety-watch.yml`). It reads only reports changed since its cursor (`moderation_state/reports_watch`), counts reports per item, and when a live public item has 3 or more it:
  - sets `review_status` back to `pending`, which the exporter already treats as unpublished,
  - writes the export marker (`export_sources/<source>/changes/<id>`) so the next catalog build notices,
  - records `moderation_holds/<kind>_<id>` with the count, the reasons and the owner.
- It then starts the export workflow so the item leaves the catalog without waiting for the hourly run.
- Review → Reports lists reported items and marks held ones. **Restore** approves the item again and clears its reports and hold. **Take down** rejects it and clears them. **Dismiss reports** clears reports on an item that is still live.
- The watcher never approves anything and never touches an item that is not public and approved.
- Time to hide is about 15 to 30 minutes plus the deploy.

## Later steps

- Under review states and rejection reasons on the author's item card, more lint rules (secrets, unknown URLs), and the Groq review worker.
- A public-stack gate: only a stack's own name, description and notes are screened, because the items on it were screened already. A stack is public only while every item on it is live.
- Verification, as a fast lane or a badge, was dropped on 2026-12-12 because a confirmed email is already required to publish. It can come back later.

## Stored data

New collections only: `moderation_holds`, `moderation_state`, and later `safety_reviews`. No field is added to any existing record.
