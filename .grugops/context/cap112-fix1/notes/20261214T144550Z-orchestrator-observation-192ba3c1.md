---
id: 20261214T144550Z-orchestrator-observation-192ba3c1
kind: observation
by: orchestrator
at: 2026-12-14T14:45:50Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - CAP-058
  - test/scripts/survey-timeouts-qe.test.ts
  - test/build/invisible-chars.test.ts
  - grugops/integration-batch-47
supersedes: 
seal: sha256:95df850d117330752bb0557cabca6bb47d30f8ba25e7998999ae8dca98348d7e
---

Batch 47 gate at bde19d9c FAILED in both runs, b47r1b and b47r2b. Each ran 9395 of 9396 tests with N=0. Lint, typecheck, build, licences and skip-integrity were all 0, so the vitest and npm test runs (rc=1) are the only failures.

The one failure in both runs is `test/build/invisible-chars.test.ts`, from the CAP-058 guard, which reports `test/scripts/survey-timeouts-qe.test.ts:151: U+FEFF`. That file came in with CAP-112 QE commit ba614b1c. Line 151 of the file has a raw byte-order mark inside a string literal. The CAP-112 gate ran at the dev head 11c566aa, before the QE test existed. The fault is deterministic, not flaky.

Routed as cap112-fix1 (mid engineer) on `grugops/qe-CAP-112` in /tmp/capdesk-cap112-qe:
- write the BOM as the escape `﻿` instead of the raw character, so the test keeps its meaning;
- make no other changes.

After the fix, the branch is merged again into batch 47, and the batch is re-gated once the lock queue (queue2) frees up. Other results from queue2:
- CAP-023 probe R-023-1, at full size: the 1536 MiB child exited 0 with maxRSS 1966 (in-process 1876); the 1280 MiB child exited 0 with maxRSS 1441. Log: scratchpad/cap023-probe/full-20261214T121426Z.log.
- gate-cap144 PASS at 408e8b63: 9084/9084, N=0, coverage 98.1/94.54/99.04/98.77.
- alone144: 25 of 25 runs had rc=0.
