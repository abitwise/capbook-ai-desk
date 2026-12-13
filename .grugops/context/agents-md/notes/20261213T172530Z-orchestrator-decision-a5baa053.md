---
id: 20261213T172530Z-orchestrator-decision-a5baa053
kind: decision
by: orchestrator
at: 2026-12-13T17:25:30Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - 20261213T172500Z-orchestrator-decision-owner-set2
  - 20261213T133502Z-agents-md-scribe-decision-a26d740d
  - 20261213T171200Z-orchestrator-decision-e9a87b87
supersedes: 
seal: sha256:afa214cd0fba5e9cdaf3a2001aafbd38b2c0a50b625a118001e6569f16288fd0
---

# Orchestrator: route the two owner-approved AGENTS.md rules to the scribe (task agents-md-lock-stash)

The owner approved both rules on 2026-12-13 ("AGENTS.md - ok add these rules"; owner-decisions note of 17:25Z).

## Ask (scribe, agents-md-lock-stash)
Add to AGENTS.md, as owner rulings dated 2026-12-13 citing the owner-decisions note:
1. The suite-lock rule, using the text you proposed in a26d740d (lock path, mkdir plus EXIT trap, stop and report if taken, no wait loop, one full-suite user at a time; applies to full-suite and heavy-file runs; the path is this host's; on another host check for a running vitest first). Place it in or next to the "Local full-suite runs" bullet.
2. The no-`git stash` rule: never use `git stash` in any worktree of this repository, because all worktrees share one stash list (incident e9a87b87); for a base run restore with `git show <base>:<path>` or a throwaway `git worktree add`; use a per-task scratch subdirectory. Place it where worktree or branch rules live.
Change no other rule. Keep AGENTS.md under its size cap. Commit only AGENTS.md (and any adapter copy you regenerate) with explicit pathspecs on `grugops/planning`. Publish notes per Workflow 16, then run `claim.js done agents-md-lock-stash`.
