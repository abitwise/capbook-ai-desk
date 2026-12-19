---
id: 20261219T122042Z-orchestrator-decision-fa53e39f
kind: decision
by: orchestrator
at: 2026-12-19T12:20:42.913Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 563cb765
supersedes: 
seal: sha256:ccfee99d2ec6cc1f42be98d6ab90ae231ed0fca081af470e0bf93dae254ce27d
---

Routing: bring CAP-028 up to `main`.

**When.** Only after batch 56 is on local `main`.

**Subject.** Branch `grugops/ticket-to-pr-CAP-028`, worktree /tmp/capdesk-cap028, head bbe714ab. A trial merge gives one conflict: the `FLAG_NOT_APPLICABLE` row of the code table in `docs/commands.md`.

**Task.** Merge local `main` into the branch. Keep both additions in that row: `policy set`, `instruments set`, `positions import`, `artifact submit`, `context` (`--subject`), with the table's alignment. Change nothing else by hand. If anything else conflicts or a test must change, stop and name it. Then run lint, typecheck, build and the light files that the ticket's diff or `docs/commands.md` reaches.

**Limits.** Commit on the branch only; no push, no board move. Light files; if a gate or a probe runs, keep off its core and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap028-merge/`), write only there and delete only that.

**Hand-back.** One short note in this context (`cap028-merge`), written from the main checkout, with the full head hash, the row as it now reads, and the test counts. Then run `claim.js done cap028-merge` there.
