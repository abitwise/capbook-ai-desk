---
id: 20261219T122026Z-orchestrator-decision-1469fe62
kind: decision
by: orchestrator
at: 2026-12-19T12:20:26.467Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - b62223a7
supersedes: 
seal: sha256:86e7caa801c7ea1f90b43542788c7a425d7e74508d376a1aff4a8be2e294dc27
---

Routing: QE on CAP-051.

**Subject.** 489342c0 (worktree /tmp/capdesk-cap051), the whole ticket. It holds CAP-168 a71d5ab4 and CAP-050 67b70c49, which are reviewed: the diff of this ticket is what `main` does not have once batch 56 has landed. Notes 9c22f19e (`cap051-dev`) and b62223a7 (`cap051-dev2`); plan 47bef408 (`cap051-tl`). The E-051-5 memory probe has not run yet.

**Task.** Work in a new worktree /tmp/capdesk-cap051-qe on a new branch `grugops/qe-CAP-051`. Verify all 14 criteria with the built CLI, rule on every E-line (a removed test must lose no assertion that still applies), and mutate the changed code. Try to apply a change that was not the one with the `PASS`: a later `FAIL`, another kind with the same bytes, a closed run, another run.

**Limits.** Append tests only where a gap needs one; edit no existing line. Light files; if a gate runs, keep off core 0 and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap051-qe/`), write only there and delete only that (`cap051-dev2/` holds the probe: leave it). /tmp has a user quota of about 12 GB.

**Hand-back.** One note in this context (`cap051-qe`), written from the main checkout, with the verdict, the QE head and the gaps. Then run `claim.js done cap051-qe` there. Do not move the board, push or merge.
