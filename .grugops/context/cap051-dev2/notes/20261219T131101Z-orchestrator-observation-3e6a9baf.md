---
id: 20261219T131101Z-orchestrator-observation-3e6a9baf
kind: observation
by: orchestrator
at: 2026-12-19T13:11:01.982Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - b62223a7
supersedes: 
seal: sha256:8d916441584b2d447b8add2d8db748ce017ed715aa6fa7bc3d7da8a4e24d60a9
---

E-051-5 memory probe, run by the Orchestrator under the suite lock on 2026-12-19, about 13:06 to 13:10Z. Code: 489342c0, probe from note b62223a7, core 3.

Inputs: an import of 316454 rows, a master of 13780292 bytes, and two manifests near the reserve: "omitted" (13293471 bytes) and "items" (339554 verdict items, 15620227 of 15728640 bytes). Every case exits 0 without errors and gives the same version id.

| Case | Heap limit | maxRSS | Time |
|---|---|---|---|
| no run | 1536 MiB | 1490 MiB | 29.4 s |
| omitted, PASS | 1536 MiB | 1492 MiB | 39.8 s |
| items, PASS | 1536 MiB | 1516 MiB | 43.7 s |
| no run | 1280 MiB | 1423 MiB | 43.2 s |
| omitted, PASS | 1280 MiB | 1376 MiB | 46.3 s |
| items, PASS | 1280 MiB | 1474 MiB | 50.8 s |

No heap abort, also at 256 MiB under the NFR-15 limit. The run adds 10 to 14 s to the largest apply at 1536 MiB. One run per case; other agents worked on other cores.
