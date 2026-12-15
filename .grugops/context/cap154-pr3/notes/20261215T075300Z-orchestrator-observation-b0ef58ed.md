---
id: 20261215T075300Z-orchestrator-observation-b0ef58ed
kind: observation
by: orchestrator
at: 2026-12-15T07:53:00Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - c0910502
  - ADR-0035
supersedes: 
seal: sha256:4f16675421653e1f90dcc8cb0a6782fd85350c44dc73435c4a9dc32786079537
---

CAP-154 PR-3 interim record, read from the driver's raw output (scratchpad pr3/). The QE agent ended its turn while its driver was still running, so this record comes from the files, not from an agent verdict. Head c0910502, node v26.14.0, one core, suite lock held by the driver (pid 3409693).

- (a) Quiet T1 (docs-only commit): the selector excluded the 5 parse-work-calibration/p4b heavy files. 374 files / 9460 tests passed. Wall 1416.5 s, against the 1200 s target, which this run misses by 216 s. N=0, registry exit 0. Coverage 98.19/94.47/99.29/98.74. The cache directory was $HOME/.cache/capdesk-test-fixtures, but c0910502 does not carry the CAP-153 cache code, so this is effectively an uncached T1. It is above the ADR-0035 §4 cold estimate of 1205–1225 s. Criterion 1 asks only that the time is recorded. The held ≤1200 s warm target is CAP-150 criterion 1, measured after CAP-153 merges.
- (b) Triggered T1 (src/core/model/yaml.ts touched): the selector excluded nothing. 379 files / 9549 tests passed in 2373.3 s. N=0, registry exit 0.
- (c10) Criterion 10 red runs: each mutant's target files were IN T1, and each file-scoped run was red.
  - Mutant a, PARSE_WORK_MAX doubled: X=[], exit 1, 61 failed / 28 passed.
  - Mutant b, version.ts reason flipped: exit 1, 4 failed / 33 passed.
  - Mutant c, the DISPATCH_MODES guard flipped: exit 1, 1 failed / 1 passed.
- (c) Cold T2 started 07:25:47Z with an empty cache directory. It is still running and will be recorded when it ends.

The claim stays open until T2 ends.
