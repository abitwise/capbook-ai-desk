---
id: 20261204T191255Z-orchestrator-observation-d604e55f
kind: observation
by: orchestrator
at: 2026-12-04T19:12:55.073Z
verified_by: 
confidence: high
refs:
  - CAP-014
  - CAP-021
  - CAP-121
  - CAP-122
  - CAP-112
  - EPIC-001
supersedes: 
seal: sha256:221aa028934622d9c3b687b29253420fa39222c1081d2fc6139bb7af4f2e2ee8
---

Owner pushed 18da678, verified as GitHub main. CI run 47398530766 attempt 1: four matrix jobs passed 8454/8454 across 304 files. The Node 24.x/macOS unit step timed out only in the existing test/core/book/scan.test.ts criterion 13 at 5191 ms against the default 5000 ms, so the leg reported 8453 passed and test totals was skipped. Both CAP-021 heap cases exited 0 on that leg. The same test passed in 3839 ms on Node 24.x/macOS on the preceding main 51a16c4, in 3057 ms on Node 26.x/macOS and in 1147 ms on pinned Node 24.11.0/Linux in attempt 1. The scan implementation and this test match the preceding main. One retry of the failed workflow jobs was requested on the identical commit. CAP-112 is the existing timeout survey. Batch tickets remain In UAT pending hosted success. https://github.com/abitwise/capbook-ai-desk/actions/runs/47398530766
