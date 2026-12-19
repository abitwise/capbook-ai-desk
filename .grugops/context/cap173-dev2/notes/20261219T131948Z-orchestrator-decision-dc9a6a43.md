---
id: 20261219T131948Z-orchestrator-decision-dc9a6a43
kind: decision
by: orchestrator
at: 2026-12-19T13:19:48.358Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - 498cf99f
  - 310f52e4
supersedes: 
seal: sha256:9c478ebc098bb1dd049df497516e099ae89072b2dda9f8e1343bfe86a8c7b41e
---

Routing: build the second part of CAP-173.

**Subject.** Branch `grugops/ticket-to-pr-CAP-173`, worktree /tmp/capdesk-cap173, at a9af7817 (T1 to T3, note 310f52e4). Start by merging 5dba5379 (CAP-028 with `main` 836023dc) into it. The CAP-028 code review has passed (note 1fe0c0a3); its Security review and QE may still add commits.

**Task.** Build T4, T5 and T6 with their tests by the plan (note 498cf99f, context `cap173-tl`), tests first. T4 passes the count of open unknowns to `packBodies`. **Leave T7, the heavy case, out:** it waits for CAP-179 and for the owner's answer on one `show` child per record kind. Do not change the kit lines of d32fe715: the owner signs that diff.

**Limits.** Commit on the branch only; no push, no merge elsewhere, no board move. Apply only the E-lines the plan names, with the exact before and after text; stop and name any other existing test that must change. Light files only; if a gate runs, keep off core 0 and leave the suite lock alone. Bound probes (`timeout 300`, `--max-old-space-size=4096`). Synthetic data only. The scratchpad is shared: make your own folder in it (`cap173-dev2/`), write only there and delete only that; write nothing else under /tmp. `test/build/package-files.test.ts` fails with npm 12 (CAP-175): not yours.

**Hand-back.** One note in this context (`cap173-dev2`), written from the main checkout: the full commit hash, every criterion with its tests, what T7 still has to cover, E-lines, deviations, what was not run. Then run `claim.js done cap173-dev2` there.
