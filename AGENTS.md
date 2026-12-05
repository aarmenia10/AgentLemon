# Rules for every AI agent working on AgentLemon

These apply to Claude Code, Codex, Copilot, Antigravity, Cursor and any other agent. They come from the owner after an incident on 2026-12-05 (README section 4) and are part of README section 3.

## Where you may work

1. **Never work in, clone into, or create a worktree inside a OneDrive folder** (or any other synced folder: Dropbox, iCloud Drive, Google Drive). Sync clients treat a branch switch, a worktree removal or `git clean` as hundreds of deleted files. On the owner's computer the only working copy is `C:\dev\AgentLemon`. Worktrees go outside every synced folder too, for example `C:\dev\AgentLemon-worktrees\<branch>`.
2. **GitHub (`aarmenia10/AgentLemon`) is the source of truth.** Commit and push before any branch switch, worktree removal, `git clean`, `git reset`, `git stash drop`, or folder move.

## Before deleting or moving files

3. Before any operation that deletes or moves more than about 50 files, stop and tell the owner what it is and why, and wait for an OK. This includes removing a worktree and running `git clean`.

## Ending a session

4. End every session with `git status` clean and every branch you touched pushed. Report anything left uncommitted, and any worktree you created and where it is.

## Everything else

The project rules, protected files and decision log are in `README.md` (sections 3 and 4). Read them before changing code.
