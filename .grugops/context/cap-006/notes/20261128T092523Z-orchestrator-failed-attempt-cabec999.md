---
id: 20261128T092523Z-orchestrator-failed-attempt-cabec999
kind: failed-attempt
by: orchestrator
at: 2026-11-28T09:25:23.120Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - NFR-01
  - src/cli/main.ts
supersedes: 
seal: sha256:18ced273ab84ae9bce89df76e952503c5f601bd3f45d3e4ed04fe1b1c8dbc728
---

Cause: gate

CAP-006 QE/E2E re-review (subtask cap-006-qe2) ended BLOCKED_NEEDS_FIX at head 3bbff40 (QE test commit 18c2a75 on top). G1, S1 and S2 are closed, no test was weakened, and the gate is green (616 tests at 18c2a75). One low-severity gap blocks: G2. A lone `-` given as a separate `--as-of` value is refused but not echoed, so `as_of` on the refusal follows the clock (NFR-01; the re-plan's R1 floor; docs/commands.md `## Output`). Same class as G1. Repro, cause in src/cli/main.ts and the fix QE proposes are in QE verdict 20261128T092435Z-qe-e2e-observation-c3359b48 (read it there; not restated). Non-blocking N6 (a handler throwing a value whose message/stack/toString throws makes run() reject) is recommended to go in with G2; N7 is cosmetic.
The engineer's self-fix budget was not used, because QE raised this after the engineer's gate run (0 of 2 used).
Second block on CAP-006. Moves so far: re-plan 20261128T001624Z-tech-lead-decision-007f0bcf (the one other move, spent, confirmed 20261128T081507Z-tech-lead-decision-5d95867f). The engineer is already senior.
Board: CAP-006 In Review -> Blocked; the Tech Lead clears it (Workflow 04 step 15).
