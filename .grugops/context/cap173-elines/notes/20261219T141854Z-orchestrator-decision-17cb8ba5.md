---
id: 20261219T141854Z-orchestrator-decision-17cb8ba5
kind: decision
by: orchestrator
at: 2026-12-19T14:18:54.215Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - c51793fd
supersedes: 
seal: sha256:e111553835612e52a047a886776f1deb12cc4cad3c9575afabae830eaa428f4a
---

Routing: QE rules on the E-lines of CAP-173 so far.

**Subject.** ed79050d (worktree /tmp/capdesk-cap173); notes c51793fd (context `cap173-dev2`) and 310f52e4 (`cap173-dev`); plan 498cf99f (`cap173-tl`).

**Task.** Rule on E-173-2, E-173-3 and the new, unplanned **E-173-5** (`test/core/context/roles.test.ts`, the full list of shipped kinds and roles; not applied yet). For each: the exact text, whether any assertion is loosened, approved or not. If you approve E-173-5, the list must stay exact. This is not the full QE of the ticket: that follows with T7.

**Limits.** Read-only: no commit. Light files only. A full gate may run on core 0: use `taskset -c 2` and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap173-elines/`), write only there and delete only that; write nothing else under /tmp.

**Hand-back.** One short note in this context (`cap173-elines`), written from the main checkout. Then run `claim.js done cap173-elines` there.
