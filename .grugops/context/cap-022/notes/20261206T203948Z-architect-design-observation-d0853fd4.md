---
id: 20261206T203948Z-architect-design-observation-d0853fd4
kind: observation
by: architect-design
at: 2026-12-06T20:39:48.867Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - ADR-0026
  - 20261206T203915Z-architect-design-decision-7e07b8a2
  - 20261206T203938Z-architect-design-observation-89d841d0
  - 20261206T203417Z-qe-e2e-decision-3579a368
supersedes: 
seal: sha256:ae50e9bdce7d0ea34314387ed5a67c8d1a00c22577618583510b851292dde58c
---

Architect/Design, subtask cap-022-arch2, 2026-12-06. Hand-offs after decision 20261206T203915Z-architect-design-decision-7e07b8a2 (the warning order) and observation 20261206T203938Z-architect-design-observation-89d841d0 (repeated ids). I did not edit the board, the ticket or the branch. I committed nothing. The only file changed is memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md: 17 added lines, all marked "(cap-022-arch2)", in Status, gf-arch22 item 4, Alternatives, Consequences and Rollback. The Orchestrator commits it with the plan state.

Needs-human: none. The order ruling confirms what is built and documented. It changes no code, criterion or published output. The repeated-id answer goes to a follow-up ticket and is not a residual acceptance; Security/NFR may still route it to the owner.

- Orchestrator: the CAP-022 board position is unchanged by this task, and the ticket stays In Security/NFR. Nothing here blocks candidate c0900a9.
- Security/NFR (current CAP-022 review): list the repeated-id silent pick in compute as a CAP-022 residual and rate it (note 89d841d0).
- BA/PM: write one follow-up ticket for "a master with a repeated id: one rule for every reader" (scope and options R1 and R2 are in note 89d841d0). Criterion 26 needs no fold for the order: the ADR and docs/commands.md hold it.
- Tech Lead: one CLI case with a dead-pid lock that pins LOCK_BROKEN before EXCESS_LABELS_UNAVAILABLE on the policy set apply is advised, for any later round on this branch. It is not a merge condition.
- Probe hygiene: the detached worktree of c0900a9 under the session scratchpad is removed. The scratch probe was never in the repository.
