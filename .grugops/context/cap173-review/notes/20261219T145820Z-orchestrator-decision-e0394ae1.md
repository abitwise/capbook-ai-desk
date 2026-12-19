---
id: 20261219T145820Z-orchestrator-decision-e0394ae1
kind: decision
by: orchestrator
at: 2026-12-19T14:58:20.789Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - c97295ad
supersedes: 
seal: sha256:b225cf7821fd034f94e3d401878a490258ddf305b605fe4a18615e0c27ecf57b
---

Routing: agent code review of CAP-173.

**Subject.** 8e6a346f (worktree /tmp/capdesk-cap173), T1 to T6. It holds CAP-028 5dba5379, which is reviewed: the diff of this ticket is what local `main` does not have. Notes 310f52e4, c51793fd and c97295ad (contexts `cap173-dev`, `cap173-dev2`, `cap173-dev3`); plan 498cf99f (`cap173-tl`); Tech Lead 6f9449d7 (`tl173b`). T7, the heavy case (criterion 8), comes later as a test-only commit with its own review. The owner signs E-173-1, the kit lines.

**Task.** You did not write this change. Review against `agent-factory/checklists/pr-review-checklist.md`: scope, criteria 1 to 7 and 9 to 11, the deviations, the order of reads (unknowns before `compute`), and whether each kit line is true of the code. Say whether a trial merge with local `main` is clean.

**Limits.** Read-only. Light files; if a gate or a heavy run holds the suite lock, keep off its core and leave the lock alone. The scratchpad is shared: make your own folder in it (`cap173-review/`), write only there and delete only that; write nothing else under /tmp, apart from a QE worktree that this note names.

**Hand-back.** One note in this context (`cap173-review`), written from the main checkout, opening `Review: pass` or `Review: changes`, with a `Commit:` line and the full hash. Then run `claim.js done cap173-review` there. Do not move the board, push or merge.
