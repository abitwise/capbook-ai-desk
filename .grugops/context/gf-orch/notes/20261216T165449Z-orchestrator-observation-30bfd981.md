---
id: 20261216T165449Z-orchestrator-observation-30bfd981
kind: observation
by: orchestrator
at: 2026-12-16T16:54:49.994Z
verified_by: 
confidence: high
refs:
  - CAP-161
  - 1302eba9
  - 92be81b3
supersedes: 
seal: sha256:021104c828464425bda75f70691c09b61f1f5f9df90d64b9876f72d10f958441
---

CAP-161 criterion 6 is met on hosted run 49840547331 (push of 0233a292 to GitHub `main`; conclusion success).

- **Result:** 9605/9605 tests in 385 files on each leg; the totals job reports 9605 on both. Job times: Linux 43 min, macOS 51 min.
- **Timeouts:** 0 lines with "Test timed out" or "Hook timed out" in either job log.
- **Survey at `--threshold 7500`:** 0 UNDECLARED, 0 UNJOINED, 0 AMBIGUOUS on both legs (Linux 28 light rows, all ok; macOS 21, all ok). No follow-up ticket is needed.
- **Headroom, at `--threshold 2500`:** the slowest UNDECLARED call took 3546 ms on macOS (`test/cli/run-faults.test.ts:60`), 24% of the new default. Linux has none. One AMBIGUOUS row per leg at this threshold, not looked into.
- **Known defect:** `parse` exits 1 on both legs. It leaves 4 lines per leg unplaced, all of one title that spans log lines (CAP-159), each 1101 ms or less, so none can reach 7500 ms.
