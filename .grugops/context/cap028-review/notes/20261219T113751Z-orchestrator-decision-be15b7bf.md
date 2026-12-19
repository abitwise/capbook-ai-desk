---
id: 20261219T113751Z-orchestrator-decision-be15b7bf
kind: decision
by: orchestrator
at: 2026-12-19T11:37:51.238Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 563cb765
supersedes: 
seal: sha256:9fe02b53429bb644de00378dca88e7fbac9e6027224a3e8fadf33f17bc9ba2bc
---

Routing: agent code review of CAP-028.

**Subject.** bbe714ab (worktree /tmp/capdesk-cap028) against 52b38121. Engineer note 563cb765 (context `cap028-dev`); plan 7d9f059c (`cap028-tl`) amended by e85d92a5 (`cap028-tl2`).

**Task.** You did not write this change. Review against `agent-factory/checklists/pr-review-checklist.md`. Rule on the four deviations, the fixed line for a missing `strategy.md` with a broken ledger, and the plan's choice 3 (at most 10 unknowns listed in the inbox). Check that the record-name prefix is a parameter of `bookSection` and `reportSection`, so that CAP-173 can reuse them, and that no owner value starts a pack line raw.

**Limits.** Read-only. Light files; if a gate runs, keep off core 0 and leave the suite lock alone. /tmp has a user quota of about 12 GB: keep scratch small and remove your own.

**Hand-back.** One note in this context (`cap028-review`), written from the main checkout, opening `Review: pass` or `Review: changes`, with a `Commit:` line and the full hash. Then run `claim.js done cap028-review` there. Do not move the board, push or merge.
