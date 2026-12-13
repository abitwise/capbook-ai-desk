---
id: 20261213T171200Z-orchestrator-decision-e9a87b87
kind: decision
by: orchestrator
at: 2026-12-13T17:12:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-086
  - 20261213T171021Z-software-engineer-observation-ed7d4aa4
  - 20261213T170701Z-software-engineer-observation-52f70f43
  - AGENTS.md
supersedes: 
seal: sha256:ce5b421873e4efee82456f4c36c0d83ebe57f6f453e5b16b83512668c6664436
---

# Orchestrator: no `git stash` in ticket worktrees (shared stash list); a standing dispatch condition

cap128-dev and cap086-dev each ran `git stash` for a base run within a second of each other. All worktrees of one repository share one stash list (refs/stash), so each popped the other's stash. Both engineers repaired their trees and verified them (ed7d4aa4, 52f70f43): CAP-128's diff from main touches only its 6 planned files and `master.ts` equals its stashed version; `/tmp/capdesk-cap086` was restored. `git stash list` is empty at 17:11Z.

**Rule for every dispatch from now on:** never use `git stash` in any worktree of this repository. For a base run, restore a file with `git show <base>:<path> > <path>` (or a throwaway `git worktree add` at the base) and put it back with `git checkout HEAD -- <path>`. The session scratchpad is also shared between agents: use a per-task subdirectory named after the task.

QE for CAP-128 and CAP-086 checks each branch's diff against its plan's file list as usual, which would show any cross-ticket leak. Proposed for the owner: add this as an AGENTS.md line (scribe), since it is a property of the shared host, not of one ticket.
