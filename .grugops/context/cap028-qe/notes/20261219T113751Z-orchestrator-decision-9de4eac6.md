---
id: 20261219T113751Z-orchestrator-decision-9de4eac6
kind: decision
by: orchestrator
at: 2026-12-19T11:37:51.278Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 563cb765
supersedes: 
seal: sha256:4023c9b9d475dce3514b940036c55392b86ba7fd6a9d7d3e8dc34fac524a31ef
---

Routing: QE on CAP-028.

**Subject.** bbe714ab (worktree /tmp/capdesk-cap028) against 52b38121. Engineer note 563cb765 (context `cap028-dev`); plan 7d9f059c (`cap028-tl`) amended by e85d92a5 (`cap028-tl2`).

**Task.** Work in a new worktree /tmp/capdesk-cap028-qe on a new branch `grugops/qe-CAP-028`. Verify every criterion, rule on E-028-1 and E-028-2, and mutate the changed code. Use the built CLI for `context desk-lead`, `context strategist` and the seven `show` kinds, on an empty book, a full one and a damaged one.

**Limits.** Append tests only where a gap needs one; edit no existing line. Light files; if a gate runs, keep off core 0 and leave the suite lock alone. /tmp has a user quota of about 12 GB: keep scratch small and remove your own.

**Hand-back.** One note in this context (`cap028-qe`), written from the main checkout, with the verdict, the QE head and the gaps. Then run `claim.js done cap028-qe` there. Do not move the board, push or merge.
