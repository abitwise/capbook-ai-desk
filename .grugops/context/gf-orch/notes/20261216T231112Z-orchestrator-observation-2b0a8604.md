---
id: 20261216T231112Z-orchestrator-observation-2b0a8604
kind: observation
by: orchestrator
at: 2026-12-16T23:11:12.386Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - CAP-030
  - 7a899a58
supersedes: 
seal: sha256:023407f986b9738755a9b282b9c7400f929c22317478fdcb084f81d6a2930c0c
---

Hosted run 49920037692 (push of 7a899a58, CAP-153 macOS fix c8b26f43) is GREEN on both legs.

- **Linux:** 10026/10026 tests, 398 files, 1338 s. **macOS:** 10026/10026 tests, 398 files, 2701 s. The `test totals` job passed.
- **The fix is confirmed on macOS:** the two F1 rows that failed in run 49901709439 pass; the run has no failed and no skipped test.
- **Timeouts:** 0 on both legs.
- **Survey at 7500 ms:** `parse` exits 0 on both legs; 0 UNDECLARED, 0 UNJOINED, 0 AMBIGUOUS (Linux 11 light rows, macOS 28).
- **Effect:** the hold on landings from note 7899f129 ends. CAP-030 and CAP-153 wait for the owner's acceptance only.
