---
id: 20261209T140117Z-orchestrator-observation-671ee476
kind: observation
by: orchestrator
at: 2026-12-09T14:01:17.116Z
verified_by: 
confidence: high
refs:
  - CAP-135
  - CAP-131
  - run:48290918686
supersedes: 
seal: sha256:0812a700cf277f7ecb40b04fb3188364a36518769e60273ac1cd8d003e6843de
---

Hosted CI run 48290918686 on pushed main 74b3d34e (contains batch 42: CAP-135 merge 3f5fb725, CAP-131 merge 833c48f1) is green on attempt 1, no rerun.
- ubuntu-latest: success, job 30m41s, vitest 1797.1 s, 322/322 files, 8799/8799.
- macos-latest: success, job 43m35s, vitest 2547.2 s, 322/322 files, 8799/8799.
- test totals: success.
- 0 TestTimeoutError and 0 EBADENGINE lines on either leg.
CAP-135 criterion 6: all 31 cases passed on both legs, 0 timeouts. Highest macOS times: out-of-band-read:191 4196 ms (T 15000), scan:165 4033, compute:359 4005, cap097-strategy-loop:72 3646, compute:339 3501, cap062-qe:108 3487, compute:267 3329 (T 15000); every other case under 2800 ms (T 10000). Times by title match from the job logs (cases under 300 ms are not printed).
CAP-131 criterion 4: figures.test.ts:399 passed, macOS 2610 ms, ubuntu 2600 ms (T 15000), 0 timeouts. G-5 closes.
CAP-134 gf-arch92: macOS job 43m35s, under the 60-minute review trigger.
Run 48318658163 on 75e93d1f (planning docs only) was in progress at the time of this note.
