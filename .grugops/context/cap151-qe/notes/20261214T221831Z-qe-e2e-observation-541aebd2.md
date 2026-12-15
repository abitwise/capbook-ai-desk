---
id: 20261214T221831Z-qe-e2e-observation-541aebd2
kind: observation
by: qe-e2e
at: 2026-12-14T22:18:31.636Z
verified_by: 
confidence: high
refs:
  - CAP-151
  - CAP-150
  - CAP-103
  - CAP-094
  - d32c3710
  - aadbce40
supersedes: 
seal: sha256:a3ae06dbaf59953d415e78f13799e56a5787af445b2aaf54ef23c6a88f65f0d3
---

CAP-151 QE (cap151-qe), stamped 2026-12-14T22:18Z. CAP-103 / CAP-094 calibration log lines, base aadbce40 vs candidate d32c3710. Sources: the engineer's per-file measurement logs (one core, coverage on, one lock hold) under /tmp/claude-1000/s/316987055407/scratchpad/m151/ (`<file>-base.log` and `<file>-cand.log`), and the two gate full-run logs under /tmp/claude-1000/s/316987055407/scratchpad/b46/: gate-gate-cap149 (tree with calibration files equal to aadbce40) and gate-gate-cap151 (d32c3710).

Method: from each log, take every `^CAP-(103|094)` line except the new `CAP-151 counting child` lines, cut at `, node v` / `: maxRSS`, so only shape, n and bytes remain, sort and diff. Per-test-count from each run's vitest JSON.

| File | lines base | lines cand | n+bytes diff | tests base | tests cand | skip/todo | JSON file s base -> cand |
|---|---|---|---|---|---|---|---|
| parse-work-calibration-p4b-2 | 33 | 33 | identical | 33/33 | 33/33 | 0/0 | 467.9 -> 232.3 |
| parse-work-calibration-p4b | 29 (incl. writer-cash n 258835, 15336125 bytes) | 29 | identical | 29/29 | 29/29 | 0/0 | 357.6 -> 167.0 |
| parse-work-p4b-qe | 14 (2 E-probe + 6 part g + 6 part h) | 14 | identical | 15/15 | 15/15 | 0/0 | 162.9 -> 101.9 |
| parse-work-calibration | 4 (CAP-094) | 4 | identical | 4/4 | 4/4 | 0/0 | 43.2 -> 25.3 |

Cross-check: all 80 candidate lines appear unchanged in the gate-cap151 full-run log, and the gate-cap149 and gate-cap151 logs have the same 96 CAP-103/CAP-094 lines (diff empty). Coverage `All files` 98.18/94.5/99.12/98.75 in both gates; `yaml.ts` 99.62/95.71/100/99.6 (uncovered line 677) in both, so moving the counting out of coverage costs no `src/core/model/yaml.ts` line. Counting children: 77 per full run; worst wall 3028 ms in the gate (2953 ms in the per-file runs), max RSS 217 MiB, against the 50 s timer and the 25 s criterion-4 bound. Heap-cap grep (gf-arch75): `git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" -- test/` gains exactly one line in each of the 4 files and none elsewhere. Light runs at d32c3710 (taskset -c 0, --maxWorkers=1, no coverage): heavy-files.test.ts, heavy-files-qe.test.ts, parse-work.test.ts, parse-work-qe.test.ts, parse-work-p4b.test.ts: 5 files, 134/134 passed, exit 0.
