# Rules for every AI agent working on AgentLemon

These apply to Claude Code, Codex, Copilot, Antigravity, Cursor and any other agent. They come from the owner after an incident on 2026-12-05 (README section 4) and are part of README section 3.

## Where you may work

1. **Every AgentLemon file on the owner's computer lives inside `C:\dev\AgentLemon`. Nothing goes anywhere else** (owner rule, 2026-12-06). That covers clones, worktrees, scratch scripts, logs, test output, downloaded tarballs and archives. Never put AgentLemon files in OneDrive or any other synced folder, the Desktop, Documents, Downloads, the home folder, or a tool's default project folder (`Documents\Codex`, `Documents\ChatGPT`, `.codex\worktrees`, `.gemini\antigravity\scratch`, `copilot-worktrees`). Sync clients treat a branch switch, a worktree removal or `git clean` as hundreds of deleted files.
   - Do not create worktrees on the owner's computer. Work on one branch at a time in `C:\dev\AgentLemon` (in Codex, choose Local, not Worktree). Run parallel work as cloud sessions (Copilot coding agent on GitHub, Codex cloud, Claude Code on the web), which leave nothing on the computer.
   - Scratch files and logs go in the git-ignored `logs\` folder inside `C:\dev\AgentLemon`. Delete scratch scripts before the session ends.
2. **GitHub (`aarmenia10/AgentLemon`) is the source of truth.** Commit and push before any branch switch, worktree removal, `git clean`, `git reset`, `git stash drop`, or folder move.

## Before deleting or moving files

3. Before any operation that deletes or moves more than about 50 files, stop and tell the owner what it is and why, and wait for an OK. This includes removing a worktree and running `git clean`.

## Ending a session

4. End every session with `git status` clean and every branch you touched pushed. Report anything left uncommitted, and any worktree you created and where it is.

## Everything else

The project rules, protected files and decision log are in `README.md` (sections 3 and 4). Read them before changing code.
