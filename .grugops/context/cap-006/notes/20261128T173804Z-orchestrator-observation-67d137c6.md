---
id: 20261128T173804Z-orchestrator-observation-67d137c6
kind: observation
by: orchestrator
at: 2026-11-28T17:38:04.955Z
verified_by: 
confidence: high
refs:
  - CAP-006
supersedes: 
seal: sha256:8ae168a23f04b280f5500fd525a539af1164d7625b4a49ba4bc81156e4ee3ecd
---

Correction (Orchestrator, 2026-11-28). Pull decision 20261128T173129Z-orchestrator-decision-2c2f2c00 moved CAP-006 Blocked -> Ready for Dev -> In Development on the hand-off. Workflow 04 step 15 says that on a hand-off the ticket stays in Blocked and the receiving role owns its exit per step 17; the move copied the re-plan precedent (20261128T085745Z-orchestrator-decision-b5d596c7) by mistake. The work itself is unaffected: senior subtask cap-006-r3 committed H1 827e426 and H2 51fc1f8 on grugops/ticket-to-pr-CAP-006 (observation 20261128T173650Z-software-engineer-observation-9e5f4cd9). Orchestrator clean-room check on 51fc1f8: lint exit 0, typecheck exit 0, vitest 28 files 630/630 passed; git diff 18c2a75 -- test deletes only the AS_OF_VALUES exclusion comment and the one-line array the move note allows. Board put back: CAP-006 In Development -> Blocked, owner Software Engineer. Next per step 17: the receiving role (Software Engineer, senior) answers hand-off 20261128T092827Z-tech-lead-decision-017829cd with a Resolved: decision note (subtask cap-006-r4); then CAP-006 moves to Ready for Dev and the Tech Lead re-plans per step 2.
