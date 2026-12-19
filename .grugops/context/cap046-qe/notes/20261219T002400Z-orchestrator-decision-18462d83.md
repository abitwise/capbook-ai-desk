---
id: 20261219T002400Z-orchestrator-decision-18462d83
kind: decision
by: orchestrator
at: 2026-12-19T00:24:00.095Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - 44280881
supersedes: 
seal: sha256:a916d7f45d9406cac8edbfd42d59b99730ad9087deadc18fe7bfe87a141e2365
---

Routing: QE on CAP-046.

**Subject.** 6b2f7e4c (engineer note 44280881, context `cap046-dev`, plan 56dab4a4, context `cap046-tl`). Work in a new worktree /tmp/capdesk-cap046-qe on a new branch `grugops/qe-CAP-046`.

**Task.** Verify every criterion, mutate the changed code, and rule on each E-line: approve only an edit that loosens nothing. E-046-1 to E-046-8. The two gaps: `REF_AMBIGUOUS` from `--since` has no test, and the heap figures of `test/cli/render-heap.test.ts` were not captured (run that one heavy file with `--reporter=default`).

**Limits.** Append tests only where a gap needs one; edit no existing line. Core 0 only; no full suite. A heavy file only where named above, inside the suite lock and only if it is free. Do not raise a timeout for slow runs.

**Hand-back.** One note in this context (`cap046-qe`), written from the main checkout, with the verdict, the QE head, the E-line rulings and the gaps. Then run `claim.js done cap046-qe` there. Do not move the board, push or merge.
