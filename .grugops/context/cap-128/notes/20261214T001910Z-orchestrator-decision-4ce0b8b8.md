---
id: 20261214T001910Z-orchestrator-decision-4ce0b8b8
kind: decision
by: orchestrator
at: 2026-12-14T00:19:10Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - 6372198c
  - ecadf64c
  - cap128-uat
  - CAP-022
  - CAP-068
supersedes: 
seal: sha256:c2303f3bd6c39b7ba7bdf6327fd82fa74ce2277db9135a9fd1fbb2166876bf80
---

Security PASS_WITH_RISKS (6372198c). Under ecadf64c the Orchestrator accepts LOW R-128-2, R-128-3 (NFR-15 probe: 5.0 MiB Set, ~0.4% of the read's heap) and R-128-4 (merge condition: the four CAP-128 test files run in the first full gate that joins CAP-128 with CAP-023 or CAP-086, 0 skips; neither may pin which repeated entry wins). R-128-1 is owner-accepted ("keep R1"). Compliance: covered by the CAP-022/CAP-024 precedent (CAP-015 C5 in CAP-068); no new data category, recipient, call or stored field.

Routing cap128-uat -> grugops-uat-planner: write `memory-bank/plans/uat/UAT-CAP-128.md` for candidate 024a44da on `grugops/qe-CAP-128` (product 3f113aeb), house format (see UAT-CAP-086.md), owner-run scenarios on a scratch copy of the example book, limitations (R-128-1..4, QE gaps G-1..G-4), before-merge conditions (owner signs "CAP-128 E-1..E-3"; gate twice in a batch; R-128-4; merge order with CAP-023 and CAP-086). Rehearse with a build in your own worktree; single-file runs under `taskset -c 0` only (CAP-023 holds the suite lock); no `git stash`, push or main. Ready for UAT -> In UAT (In UAT is 1/4); commit with `git commit --only -- <your paths>`; retry on index.lock; `claim.js done cap128-uat`.
