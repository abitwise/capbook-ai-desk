---
id: 20261213T134400Z-orchestrator-decision-61ca96f0
kind: decision
by: orchestrator
at: 2026-12-13T13:44:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - 20261213T132333Z-software-engineer-observation-07d728e7
  - 20261213T132333Z-software-engineer-decision-7f9c347d
  - 20261213T132333Z-software-engineer-observation-7cf3db71
  - branch:grugops/ticket-to-pr-CAP-024
  - memory-bank/50-decisions/ADR-0006
  - memory-bank/50-decisions/ADR-0026
supersedes: 
seal: sha256:c9994a1244bc4d2b40f544df64d24e2365e487266ec679e992944b9f57c59685
---

# Orchestrator: cap024-dev lock-blocked (code complete); runs re-queued as cap024-dev2; ADR pointer fix routed (cap-024-arch4)

cap024-dev is done (done/ verified) with status lock-blocked: T1 to T8 committed on `grugops/ticket-to-pr-CAP-024` (03c476ff; E-1 38517793, E-2 2e46a6f9, E-3 04c013cf), 102 new light tests and 572 regression tests green single-file, typecheck/lint/build clean. Left, all under the suite lock: build plus heavy `run-heap.test.ts` measure, timeouts set to 4× measured (cap 60000, split and report over the cap), heavy confirm run, gate-form full run with skip checks, `npm test -- --maxWorkers=1`, then In Review. Deviations in 7f9c347d (incl. tests written after the code, not red first: for QE to weigh).

**Lock order:** cap140-dev holds the lock (planned end about 14:14Z). Next holder is cap024-dev2, then cap086-dev's full runs. cap024-dev2 is dispatched when cap140-dev hands back.

## Ask (Architect, cap-024-arch4)
Add one pointer line each to ADR-0006 (after the cap-024-arch pointer in Status) and ADR-0026 (after its cap-024-arch pointer) saying ADR-0030 decision 7 is accepted as option A (owner M1, 2026-12-13, note 7b655264; cap-024-arch3 3a144dc3), so neither still reads "M1, not approved". Edit nothing else. No code, no runs. Commit only those two ADRs with explicit pathspecs on `grugops/planning`. Publish notes per Workflow 16, then run `claim.js done cap-024-arch4`.
