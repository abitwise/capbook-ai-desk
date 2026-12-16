---
id: 20261216T205024Z-orchestrator-observation-da203303
kind: observation
by: orchestrator
at: 2026-12-16T20:50:24.346Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - CAP-153
  - 838da650
supersedes: 
seal: sha256:bb024b5e27ca5a8ac9cdcf0c3db17487f8146a51aebbeda9219097f1fa17da95
---

Batch 51 landed on local `main` at 838da650: CAP-153 (1e1c78c2) and CAP-030 (a6c897ba, with the QE tests of d010ae15).

- **T2 gate PASS** at 838da650baf07f8449f09af48d8390fd9819c81e (gate5.sh, label b51, one core, Node v26.14.0): 10025/10025 tests in 398 files, N=0, registry check 0, vitest 2163 s, Lines 98.76, calibration 66 lines identical, CI-mode check 275/275, cache directory empty before the run and 0 entries after. No gate stamp on this host: no verdict stands behind this result.
- **Slowest files:** positions-import-heap 281.0 s, calibration-p4b-2 228.7 s, instruments-heap 166.0 s, calibration-p4b 165.1 s, render-heap 160.7 s.
- **render-heap, all children exit 0 at 1536 MiB:** (a) json 1565, text 1445; (b) json 1479, text 1359; (c) json 1168, text 1133; (d) text 1335 MiB maxRSS. (b) is under QE's 1575 trigger. (a) json was 1433 in the engineer's run on the same code, so maxRSS moves by more than 100 MiB between runs.
- **Reviews:** CAP-153 3ea0ea2a (superseded by a QE FAIL ab3affb1), fd47e877, f07da7d8, QE b7cd6fe8; CAP-030 843dead7, 9fcb88b8, Security 386fd2cb, QE 6e4f51ac and 89c0007d.
- **Order kept:** hosted run 49874223301 of batch 50 was green before this landing (8f61f17e).
