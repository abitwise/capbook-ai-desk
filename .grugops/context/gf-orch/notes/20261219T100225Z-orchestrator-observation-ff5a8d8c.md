---
id: 20261219T100225Z-orchestrator-observation-ff5a8d8c
kind: observation
by: orchestrator
at: 2026-12-19T10:02:25.082Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - CAP-152
  - CAP-041
supersedes: 
seal: sha256:9eba9269a67ee0ba5c5bc1c8b8a2058af4224cd077ab9fa5928fa6d5302fdccc
---

Hosted CI run 50469913598 (`main` a68f202e, batch 54): green on both legs, 10958/10958 in 432 files on each, and the totals job passes.

Timeout survey with `scripts/survey-timeouts.mjs`:
- Parse: the count check passes on both legs (Linux 1317 + 432 = 1749; macOS 2656 + 432 = 3088). 0 "Test timed out" lines.
- Join at 7500 ms: Linux 32 light rows, macOS 23, all ok.
- Join at 2500 ms, for information: Linux 2 UNDECLARED and 1 AMBIGUOUS, macOS 7 and 1.
- `test/core/model/escape.test.ts:234`: 6240 ms on Linux (6729 ms in batch 53), 4183 ms on macOS; 42% of the 15 000 ms default.

No follow-up ticket is needed. The survey due before the next landing is done.
