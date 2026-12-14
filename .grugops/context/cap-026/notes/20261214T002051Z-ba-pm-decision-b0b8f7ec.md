---
id: 20261214T002051Z-ba-pm-decision-b0b8f7ec
kind: decision
by: ba-pm
at: 2026-12-14T00:20:51.785Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - CAP-145
  - CAP-025
  - CAP-033
  - CAP-050
  - EPIC-001
  - FEAT-005
  - ADR-0030
  - ADR-0032
  - NFR-10
  - NFR-14
  - NFR-15
  - cap026-ba-split
  - 336fd374
  - 54a834bc
  - 2165c257
  - fc850568
supersedes: 
seal: sha256:bbd13fd177bf7e1c7b01e481e299c7c5f3573a4ef738d79f6c8ed8abfad34e77
---

CAP-026: split taken (task cap026-ba-split, routing 336fd374). The run half is the new CAP-145 (Ready, S, P1). CAP-026 stays In Design on owner item D-26-4b; size L, P1 unchanged.

Why: Tech Lead 54a834bc and Architect 2165c257 both recommend it. The run half needs none of D-26-2 to D-26-5 or D-26-4b, so it can be dispatched now. CAP-025 needs only that half. The 4b40eea0 reason for not splitting ("a separate ticket only adds a merge-order rule") no longer holds now that the pack half waits on the owner.

Moved to CAP-145:
- T1's RUN_NOT_OPEN half (registry and docs; E-1 count +1).
- T2: the shared open-run check, at library level, with the field set by the caller.
- T3: S24-1 in checkedWrite (ADR-0030 decision 15).
- T4: run start --harness step 1.
- Criteria 17 and 18, now CAP-145 criteria 4 and 5.
- The library forms of criteria 13 and 14, now CAP-145 criteria 2 and 3.
- The run-heap.test.ts lock run.

CAP-026 changes:
- Criteria 17 and 18 are struck as moved.
- Criterion 15 now registers PACK_REQUIRED_OVER_BUDGET only (in neither list on main, Tech Lead T1).
- Criterion 14 gains an abandoned-run fixture case, moved from CAP-025 criterion 2.
- CAP-145 is added as a dependency (unmerged; merges first).
- S24-1 scope bullet struck with a pointer; out-of-scope, NFR, test-note, size, readiness, Tech Lead plan, trace and board lines added.
- show and every pack criterion (1 to 14, 16, 19 to 22) stay here.

Dependency changes:
- CAP-025 now depends on CAP-145, not CAP-026. CAP-026 is related. CAP-025 criterion 2 (context --run) moved to CAP-026 criterion 14, with its number kept. CAP-025 stays Ready, M, P1.
- S24-1 (fc850568) binds CAP-145. It merges before CAP-025 and CAP-026; the Orchestrator enforces this at dispatch.
- CAP-050's dependency now names CAP-145 instead of CAP-026.
- CAP-033 has a board note to add CAP-145 at its next Definition of Ready touch.

Board: CAP-145 placed in Ready (8/8; Ready is now full). In Design is unchanged at 1/2.
