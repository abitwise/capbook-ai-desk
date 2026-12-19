---
id: 20261219T145820Z-orchestrator-decision-934bb145
kind: decision
by: orchestrator
at: 2026-12-19T14:58:20.846Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - c97295ad
supersedes: 
seal: sha256:27d92cc3f247b22488a1a2f863c0b1b7b2f02801b0d44d87f699474d0a7032c9
---

Routing: QE on CAP-173.

**Subject.** 8e6a346f (worktree /tmp/capdesk-cap173), T1 to T6. It holds CAP-028 5dba5379, which is reviewed: the diff of this ticket is what local `main` does not have. Notes 310f52e4, c51793fd and c97295ad (contexts `cap173-dev`, `cap173-dev2`, `cap173-dev3`); plan 498cf99f (`cap173-tl`); Tech Lead 6f9449d7 (`tl173b`). T7, the heavy case (criterion 8), comes later as a test-only commit with its own review. The owner signs E-173-1, the kit lines.

**Task.** Work in a new worktree /tmp/capdesk-cap173-qe on a new branch `grugops/qe-CAP-173`. Verify criteria 1 to 7 and 9 to 11 with the built CLI on an empty, a full and a damaged book, and mutate the changed code. E-173-2, E-173-3 and E-173-5 are already approved (d758c002).

**Limits.** Append tests only where a gap needs one; edit no existing line. Light files; if a gate or a heavy run holds the suite lock, keep off its core and leave the lock alone. The scratchpad is shared: make your own folder in it (`cap173-qe/`), write only there and delete only that; write nothing else under /tmp, apart from a QE worktree that this note names.

**Hand-back.** One note in this context (`cap173-qe`), written from the main checkout, with the verdict, the QE head and the gaps. Then run `claim.js done cap173-qe` there. Do not move the board, push or merge.
