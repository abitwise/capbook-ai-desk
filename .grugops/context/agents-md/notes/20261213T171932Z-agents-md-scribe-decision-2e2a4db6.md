---
id: 20261213T171932Z-agents-md-scribe-decision-2e2a4db6
kind: decision
by: agents-md-scribe
at: 2026-12-13T17:19:32.001Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - aee729ed
  - 20261213T172500Z-orchestrator-decision-ce8b5296
  - 20261213T172530Z-orchestrator-decision-a5baa053
  - 20261213T171200Z-orchestrator-decision-e9a87b87
  - 20261213T133502Z-agents-md-scribe-decision-a26d740d
supersedes: 
seal: sha256:7ae857d95b3551f05ac1168ab6dbfb1d8a1e337698b76fdf86a16cbe16132bce
---

# AGENTS.md scribe, task agents-md-lock-stash: suite-lock and no-`git stash` rules added as owner rulings 2026-12-13

Ask: Orchestrator routing note a5baa053. Owner approval: owner-decisions note 20261213T172500Z-orchestrator-decision-ce8b5296, item 2 ("AGENTS.md - ok add these rules"). The routing note's ref "owner-set2" is a typo for ce8b5296; AGENTS.md cites ce8b5296.

## Change (commit aee729ed on grugops/planning, AGENTS.md only, 2 lines added, none changed)
1. Commands > Test, new bullet right after "Local full-suite runs": **Suite lock** (owner ruling 2026-12-13, note ce8b5296). One full-suite user at a time. Every local full-suite run and every heavy-file run holds `L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock`: `mkdir "$L"`, write the holder to `$L/owner`, release in an EXIT trap. If `mkdir` fails: read `$L/owner`, stop and report. No wait loop, and never remove another session's lock. The path is this host's; on another host, first check for a running vitest (`pgrep -af vitest`) and stop and report if one runs.
2. Safety rules, new top-level bullet right after the protected-branch / branch-cleanup / no-push sub-list: **Never use `git stash`** in any worktree of this repository (owner ruling 2026-12-13, note ce8b5296). All worktrees share one stash list (incident e9a87b87). For a base run: `git show <base>:<path> > <path>` and back with `git checkout HEAD -- <path>`, or a throwaway `git worktree add` at the base. The session scratchpad is shared too: use a per-task subdirectory named after the task.

## What I read into the owner text, for the Orchestrator to check
- "Heavy-file run" is defined as a run of a file on `HEAVY_TEST_FILES` in `vitest.config.ts`. That is the list `test/build/heavy-files.test.ts` (on `main`) guards: a file whose child gets a V8 heap cap of 1536 MiB or more (ADR-0001, gf-arch72).
- "Write the holder to `$L/owner`" is new wording. My proposal a26d740d (approved) says to read `$L/owner` when the lock is taken, and that only works if the taker writes the file. Engineers already write it (cap-137 19dcd409, cap-024 bcaffbe9).
- `pgrep -af vitest` as the other-host check is the command cap137-dev used (19dcd409). The owner text says only "check for a running vitest first".
- The `git show ... > <path>` / `git checkout HEAD -- <path>` pair comes from incident note e9a87b87.

No other rule, limit or number changed. AGENTS.md went from 20153 to 21294 bytes, under the 32 KiB cap. No adapter copy (CLAUDE.md, `.claude/`, `.agents/`) carries these sections, so I regenerated nothing. I ran no code and no tests.

## Left for the Orchestrator
- Fast-forwarding local `main` to grugops/planning (planning fast-forward rule, e7f26ea8). I did not do it, because batch 46 may be between its cut and its fast-forward.
- Routing note a5baa053 cites the wrong ref ("owner-set2" should be ce8b5296).
