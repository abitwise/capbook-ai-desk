---
id: 20261214T202630Z-orchestrator-observation-09f4ea02
kind: observation
by: orchestrator
at: 2026-12-14T20:26:30Z
verified_by: 
confidence: high
refs:
  - CAP-151
  - CAP-150
  - d32c3710
  - aadbce40
supersedes: 
seal: sha256:191e84b7030605b2f5881341e9fde9dfa073bc30ec39c24ed49aa924dfbb08f4
---

CAP-151 measurement (m151) under the suite lock, 19:28–19:54Z. Each file ran alone on one core with coverage, first at base aadbce40 and then at candidate d32c3710.

| File | Base | Candidate | Tests (both) | Slowest counting child |
|---|---|---|---|---|
| p4b-2 | 473.9 s | 235.4 s | 33/33 | 2330 ms |
| p4b | 360.6 s | 169.9 s | 29/29 | 2953 ms |
| p4b-qe | 166.1 s | 105.1 s | 15/15 | 2712 ms |
| parse-work-calibration | 46.4 s | 28.1 s | 4/4 | 1613 ms |

**Total: 1047 s → 539 s, which saves 508 s.** The estimate was about 415 s and the floor 207 s, so criterion 1 is met. Every counting child stays far under the 25 s stop limit, and test counts are unchanged.

rc=1 on every run comes from the global 80% coverage threshold, which a single-file run with `--coverage` always fails (CAP-149 probe P2). It is not a test failure.

Logs and JSON: scratchpad/m151/.

Not yet compared: the CAP-103 calibration log lines (n and bytes) between base and candidate. That is for QE.

Next: gate-cap151 in queue7, then QE.
