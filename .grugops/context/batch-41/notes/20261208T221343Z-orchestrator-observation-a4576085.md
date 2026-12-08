---
id: 20261208T221343Z-orchestrator-observation-a4576085
kind: observation
by: orchestrator
at: 2026-12-08T22:13:43.378Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - CAP-123
  - CAP-129
  - CAP-130
  - CAP-134
  - CAP-017
  - CAP-135
  - run:48105952872
supersedes: 
seal: sha256:96cf3579071e5b531076299918f9ebb865f6c3d7be07e2de3e29dedd4f78e284
---

Hosted CI run 48105952872 on pushed main f95fa7d2 (batch 41: CAP-130, CAP-123, CAP-129, CAP-134) is green on attempt 2. The owner chose a rerun of the failed macOS job only (attempt 1 failed on 2 TestTimeoutErrors at the 5000 ms default, observation 0ff6a3a2; routed to CAP-135).
- ubuntu-latest (attempt 1): success, job 24m25s, vitest 1427.5 s, 8799/8799.
- macos-latest (attempt 2): success, job 44m02s (21:28:02 to 22:12:04Z), vitest 2575.0 s, 322/322 files, 8799/8799.
- test totals: success.
CAP-134 criterion 6: both legs under the 75-minute limit; macOS 44m02s is under the 60-minute review trigger (gf-arch92). Attempt 1 macOS took 50m19s, also under it.
CAP-130 criterion 9: 0 EBADENGINE lines on either leg.
CAP-123: positions-import-heap.test.ts passed on both legs; macOS took 547.9 s for its 2 cases (heavy lane). R-123-2 closes.
CAP-129: cap129-scan-parity, -scan-swap, -scan-listing and -command-listings passed on both legs.
The attempt-2 macOS times for the CAP-135 cases: compute.test.ts:267 3129 ms; out-of-band-read.test.ts:191 4510 ms (90% of the default); figures.test.ts:399 1779 ms.
