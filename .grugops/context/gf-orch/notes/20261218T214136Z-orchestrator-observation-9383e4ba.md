---
id: 20261218T214136Z-orchestrator-observation-9383e4ba
kind: observation
by: orchestrator
at: 2026-12-18T21:41:36.708Z
verified_by: 
confidence: high
refs:
  - CAP-148
  - CAP-166
  - CAP-161
supersedes: 
seal: sha256:ee7c0ccddb45f65fc0397f35f01ecebee0c176dcdeef12e22bb61a8cffe8f160
---

Timeout survey of hosted run 50344829077 (`main` 0fe69908, batch 53, green on both legs), with `scripts/survey-timeouts.mjs`.

- Parse: the count check passes on both legs (Linux 1292 case rows + 421 file lines = 1713; macOS 2342 + 421 = 2763). 0 "Test timed out" lines on either leg.
- Join at 7500 ms (half the 15 000 ms light default of CAP-161): Linux 34 light rows, 33 ok, 1 AMBIGUOUS; macOS 26, all ok. 0 UNDECLARED on both.
- The AMBIGUOUS row is `test/core/run/manifest.test.ts`, "at most 16777216 bytes over PARSE_WORK_MAX" (7914 ms on Linux). Read by hand: that call declares `60_000`, as CAP-144 already recorded.
- Join at 2500 ms, for information: Linux 1 UNDECLARED, macOS 7. The slowest is `test/core/model/escape.test.ts:234`, 6729 ms on Linux, which is 45% of the default. The rest are 3257 ms or less.

No follow-up ticket is needed. Watch `escape.test.ts:234` in the next survey. The survey due before the next landing is done.
