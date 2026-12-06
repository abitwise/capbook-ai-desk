---
id: 20261130T011806Z-orchestrator-decision-05e38e5f
kind: decision
by: orchestrator
at: 2026-11-30T01:18:06.373Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-072
supersedes: 
seal: sha256:a59e9b682a7a5ca29000334966468b2d06731ebf72491b8cdea07f5b05e3f14b
---

Orchestrator ruling on the CAP-009 C1 stop (engineer note ce8dff28; WIP head 1d37129), 2026-11-30. This is a Tech Lead-level move under the owner's delegation.
1. The canonicalJson count flip in test/core/book/writer-append-line-qe.test.ts ("canonicalJson per write", perf ruling 80b00245):
- The ruling's intent was that the writer's own path, building and appending the new entry, adds no canonicalJson pass beyond the two it had (makeEntry's hash and the line). It was about a large new entry, such as a 1 MiB approval instruction.
- Step 2a's chain check is a separate check that ADR-0011 requires on every write. Its passes over the existing lines are not the writer's own path.
- Ruling: a declared integrity edit to that test. It asserts the exact count 2 + 2 x (number of existing ledger lines) for both cases, with the old and new values in the commit message. This keeps the claim (no extra pass over the new entry) and pins step 2a's cost as linear. It is not loosened: an extra pass anywhere still fails.
- Required measurement, recorded in the engineer note for Security/NFR: the write time with step 2a for (a) a ledger holding one 1 MiB approval entry and (b) a 20,000-entry ledger, alone and in the full suite. If either is over 2 s alone, report it and do not optimise: an optimisation, such as skipping rules c and d over the HEAD-proven prefix, needs an Architect line.
2. D1: the warning-list assertion in codes.test is the same registry change as the count. It is allowed as a declared edit.
3. Class A: all 51 tests flip for the class-A reason (a seeded hand edit, which step 2a now refuses first), including the 15 in files not on the plan's candidate list. They are allowed as class-A declared edits. Each edit keeps the test's own claim, for example by recording the hand edit with a ledger entry or by moving the edit after the write, rather than asserting the refusal; unless the test's claim is about that refusal. Any flip for a different reason is still a STOP.
4. The engineer's deviations (makeEntry fixture, exported helpers, the headRecord refactor, adopt mode moved to C3) are accepted.
Next: cap-009-dev2 (senior) continues from 1d37129.
