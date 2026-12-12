# Rules for every AI agent working on AgentLemon

These apply to Claude Code, Codex, Copilot, Antigravity, Cursor and any other agent. They come from the owner after an incident on 2026-12-05 (README section 4) and are part of README section 3.

## Where you may work

1. **Nothing from AgentLemon lives on the owner's computer** (owner rule, 2026-12-08; replaces the one-folder rule of 2026-12-06). All work runs in the cloud: a GitHub Codespace (opened from the VS Code desktop app or the browser), Codex cloud tasks, the Copilot coding agent on GitHub, or Claude Code on the web. Never clone the repository, create a worktree, run npm, builds, tests or the Firebase emulator, or download project files on the owner's Windows computer. When a tool offers Local, Worktree or Cloud, choose Cloud. If a step truly needs the owner's computer (for example a check on their phone or in their own browser), say so and ask first.
   - Never put AgentLemon files in OneDrive or any other synced folder. Sync clients treat a branch switch or `git clean` as hundreds of deleted files.
   - Scratch files and logs go in the git-ignored `logs/` folder of the cloud checkout. Delete scratch scripts before the session ends.
2. **GitHub (`aarmenia10/AgentLemon`) is the source of truth.** Commit and push before any branch switch, worktree removal, `git clean`, `git reset`, `git stash drop`, or folder move.

## Before deleting or moving files

3. Before any operation that deletes or moves more than about 50 files, stop and tell the owner what it is and why, and wait for an OK. This includes removing a worktree and running `git clean`.

## Ending a session

4. End every session with `git status` clean and every branch you touched pushed. Report anything left uncommitted, and any worktree you created and where it is.

## Working with Codex

5. **Codex branches.** Aidan's Codex works on `codex/` branches, never pushes to a `claude/` branch or any branch another session is using, and never pushes to `main`. Stav is a GitHub collaborator and an equal contributor like Tommy (owner decision, README section 4, 2026-12-11): Stav's Codex may merge its own PRs and may push to `main`, the same freedom Tommy has. Before it merges or pushes, `npm run lint`, `npm run format:check`, `npm run build`, `npm test` and any check the change touches must pass, because a push to `main` deploys the live site. It never force-pushes and never rewrites history on `main`.
6. **Who merges.** The rule "a Claude thread reviews, reruns every check and screenshots UI at 1440 and 375 px before squash-merging" applies to Aidan's work only, because Aidan orchestrates through Claude. Stav's and Tommy's Codex do not wait for a Claude thread. Protected files still need Aidan's or Tommy's agreement recorded in README section 4, whoever merges, and every decision still gets a README section 4 row.
7. **Results live on GitHub.** Codex reports in the PR description and comments. The owner does not paste Codex output back; Claude threads read the PR, its checks and its comments.
8. **A Codex task names its scope.** Each task lists the files it may touch and the checks it must run. Protected files stay off limits unless the task says the owner agreed and where it is recorded in README section 4.

## Everything else

The project rules, protected files and decision log are in `README.md` (sections 3 and 4). Read them before changing code.
