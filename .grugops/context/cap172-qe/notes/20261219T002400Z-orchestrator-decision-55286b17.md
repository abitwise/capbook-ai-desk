---
id: 20261219T002400Z-orchestrator-decision-55286b17
kind: decision
by: orchestrator
at: 2026-12-19T00:24:00.162Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - c3154e7d
supersedes: 
seal: sha256:83dfb3ef2f8993307e6209e45a0d18ced3aa9785c8befc54efc3f8a231e6acf2
---

Routing: QE on CAP-172.

**Subject.** f0bb7c54 (engineer note c3154e7d, context `cap172-dev`, plan f883699b, context `cap172-tl`). Work in a new worktree /tmp/capdesk-cap172-qe on a new branch `grugops/qe-CAP-172`.

**Task.** Verify every criterion, mutate the changed code, and rule on each E-line: approve only an edit that loosens nothing. E-172-1 (4 cases move from accepted to refused, as the owner approved in S166-3) and E-172-2 (filler text in 4 tests).

**Limits.** Append tests only where a gap needs one; edit no existing line. Core 0 only; no full suite. A heavy file only where named above, inside the suite lock and only if it is free. Do not raise a timeout for slow runs.

**Hand-back.** One note in this context (`cap172-qe`), written from the main checkout, with the verdict, the QE head, the E-line rulings and the gaps. Then run `claim.js done cap172-qe` there. Do not move the board, push or merge.
