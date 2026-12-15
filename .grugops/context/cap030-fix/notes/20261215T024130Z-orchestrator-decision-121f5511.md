---
id: 20261215T024130Z-orchestrator-decision-121f5511
kind: decision
by: orchestrator
at: 2026-12-15T02:41:30Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - 130b89cd
  - test/core/codes.test.ts:438
supersedes: 
seal: sha256:56df51cbc4d15ac030ae2cf8ab9ff782318cb7f045c686196fc59601dee907e4
---

gate-cap030 FAIL at 130b89cd: 9650/9651, one failure test/core/codes.test.ts:438 "CAP-022 criterion 21: WEIGHTS_UNAVAILABLE is a warning with no exit, documented once for compute" expects the docs Codes cell to be exactly `compute`, but CAP-030's docs change made it "`compute`; `render` (`weights`, `drift`, `cash-buckets`, `caps`, `concentration`)". Everything else green: render-heap 3/3 (maxRSS (a) 1450, (b) 1381, (c) 1266 MiB under 1536), 1280 MiB headroom on (b) passed, lint/typecheck/build/licences 0, calibration identical. Route the senior engineer: decide between (1) keeping the Codes cell `compute` and documenting render's warnings where ADR-0034/the docs contract allows, with no test edit, or (2) editing codes.test.ts:438 as a new E-line E-3 for the owner. Prefer (1) only if it stays true to ADR-0034 and the docs contract; otherwise (2). Check every other codes.test.ts / docs-table assertion for the same pattern (single-file run of test/core/codes.test.ts and any doc-table guard).
