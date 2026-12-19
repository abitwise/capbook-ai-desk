---
id: 20261219T120115Z-orchestrator-observation-d8e65a19
kind: observation
by: orchestrator
at: 2026-12-19T12:01:15.629Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - CAP-172
supersedes: 
seal: sha256:04205b45523b8dadb1431727e57636c49cf7576c5ffd271b45921635f704f16f
---

Hosted CI run 50479689414 (`main` 768486d0, batch 55): green on both legs, 11061/11061 in 440 files on each, and the totals job passes. Linux took 24 min, macOS 54 min (43 in batch 54); the job limit is 75.

Timeout survey with `scripts/survey-timeouts.mjs`:
- Parse: the count check passes on both legs (Linux 721 + 440 = 1161; macOS 2654 + 440 = 3094). 0 "Test timed out" lines.
- Join at 7500 ms: Linux 11 light rows, macOS 35, all ok.
- Join at 2500 ms, for information: Linux 1 UNDECLARED and 1 AMBIGUOUS, macOS 11 and 1.
- `test/cli/render-heap.test.ts`: 428 s on Linux, 728 s on macOS, 768 s in the local gate (338, 254 and 162 s in batch 54). CAP-028 adds one more case to this file and CAP-173 plans one.

The survey due before the next landing is done. Follow-up: the Tech Lead plans how to keep the macOS leg well under 75 min.
