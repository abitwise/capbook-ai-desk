---
id: 20261214T144750Z-orchestrator-decision-a669c225
kind: decision
by: orchestrator
at: 2026-12-14T14:47:50Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - CAP-023
  - grugops/integration-batch-47
  - R-023-1
supersedes: 
seal: sha256:34cddc93ad7c31a50bb44732a2080f886b0605844439502e2f4455f377bd46d2
---

**cap112-fix1 is done.** The engineer's observation is ab8a449a.
- The fix is commit b9cec21c on grugops/qe-CAP-112. It changes one line: a raw U+FEFF becomes the escape `﻿`.
- I checked the file and it holds 0 raw BOM bytes.
- I merged the fix into batch 47 as eb430dec, a clean `--no-ff` merge.
- In /tmp/capdesk-b47: tsc gave 0, and the light files invisible-chars and survey-timeouts-qe passed 23/23.

**Lock queue reordered.** I stopped queue2.sh, which is mine (pid 222975, SIGTERM to that pid only). Its in-flight gate-cap146 (pid 1871273) keeps running and holds the lock until it ends. queue3.sh first waits for that pid, then runs in this order:
1. batch 47 re-gate b47r1c, then b47r2c, at eb430dec (it stops if r1c is not PASS);
2. gate-cap091;
3. gate-cap090.

Also noted: gate.sh returns rc 0 even when the gate FAILs. queue3 therefore checks the `GATE <label> PASS` line, not rc.

**CAP-023 probe R-023-1 met.** The condition was set in 3801b52d, and the full-size run is in observation 192ba3c1. Both children exited 0: maxRSS 1966 MiB at 1536 MiB heap, and 1441 MiB at 1280 MiB heap. CAP-023 (QE 27fc430f) is clear for batch 48 after batch 47 closes.
