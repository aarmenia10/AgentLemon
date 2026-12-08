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

## Everything else

The project rules, protected files and decision log are in `README.md` (sections 3 and 4). Read them before changing code.
