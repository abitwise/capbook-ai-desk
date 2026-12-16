---
id: 20261216T190207Z-orchestrator-observation-8f61f17e
kind: observation
by: orchestrator
at: 2026-12-16T19:02:07.322Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - CAP-151
  - CAP-154
  - CAP-159
  - 6443dc04
supersedes: 
seal: sha256:b774492cb011455c439ace320cd533e20004fceaf2a6d39d2c20d8afb56c3b36
---

Hosted run 49874223301 (push of 6443dc04, batch 50: CAP-149, CAP-151, CAP-154, CAP-159) is green.

- **Result:** 9642/9642 tests in 388 files on each leg; the totals job reports 9642 on both. Job times: Linux 21 min, macOS 23 min (run 49840547331 before it: 43 and 51 min). The share due to CAP-151 and the share due to the runners are UNKNOWN.
- **Timeouts:** 0 on both legs. Survey at `--threshold 7500`: 0 UNDECLARED, 0 UNJOINED, 0 AMBIGUOUS on both.
- **CAP-159 on its first live run:** `parse` exits 0 on both legs, count check equal (Linux 818 + 388 = 1206, macOS 1894 + 388 = 2282).
- **Open for the four tickets:** only the owner's acceptance.
