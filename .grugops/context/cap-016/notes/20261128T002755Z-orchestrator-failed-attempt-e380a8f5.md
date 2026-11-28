---
id: 20261128T002755Z-orchestrator-failed-attempt-e380a8f5
kind: failed-attempt
by: orchestrator
at: 2026-11-28T00:27:55.414Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - NFR-10
  - src/core/positions/csv.ts
supersedes: 
seal: sha256:f26278121b97000dee800c830993ff5d96ec9390af62b3ddc1ada74ae7a9a5bc
---

Cause: gate

CAP-016 QE/E2E review (subtask cap-016-qe) ended BLOCKED_NEEDS_FIX at head 0d5541a (QE commits 4a2a4c5, 53ec025, 2fbba88 on top; the last two add a deliberately red linear-time test). All 11 acceptance criteria pass. One plan floor fails: the tokeniser is quadratic on a long line of quoted fields, because `countLf` in src/core/positions/csv.ts scans past `to`. Measurements, the confirmed one-line cause and the red test are in QE verdict 20261128T002651Z-qe-e2e-observation-9a4d55f3. Non-blocking O1–O4 and the Security hand-off S1–S8 are in 20261128T002700Z-qe-e2e-observation-bbf93d9a (read them there; not restated).
Since the review, the Architect ruled two changes to CAP-016 (gf-arch14 decision 20261128T002146Z-architect-design-decision-17819b09): a NUL byte makes the file CSV_ENCODING_UNSUPPORTED, and an empty `type` cell gives VALUE_MISSING. Both stay inside csv.ts, rows.ts and their tests. The re-plan should carry them.
The engineer's self-fix budget was not used, because QE raised this after the engineer's gate run. First block on CAP-016; no Move: yet.
Board: CAP-016 In Review → Blocked; the Tech Lead clears it (Workflow 04 step 15).
