---
id: 20261208T131710Z-orchestrator-observation-50e7bb10
kind: observation
by: orchestrator
at: 2026-12-08T13:17:10.860Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - R-123-2
  - run-48060265482
  - c9da2dc1
  - .github/workflows/ci.yml
supersedes: 
seal: sha256:0e891c41cebac341d5ccc7a45d7ad74960a3fd71d975700f8e3b063682cce7cf
---

Hosted CI on pushed main c9da2dc1 (contains CAP-022 batch 40), Orchestrator, 2026-12-08.

Run 48060265482: node 26.x / ubuntu-latest success (unit step 12:30:47-13:03:06Z, 32m19s). node 26.x / macos-latest CANCELLED: "The job has exceeded the maximum execution time of 45m0s" (job 12:30:10-13:15:35Z; unit step started 12:31:05Z, still running at cancel, every test so far passing; last lines were heavy files prices-heap, parse-work-write-p4b, parse-work-diff-qe). test totals skipped. No test failed.
macOS unit step on earlier main runs: 6507a411 37m21s, 7941ea4c 33m10s. CAP-022 added more than 7 minutes on macOS.
This is R-123-2 (Security/NFR 441193c1, MEDIUM) realised before CAP-123 merged. Main is red on the host until the job limit or the suite time changes. CAP-022 cannot close (needs green hosted CI). The gates job's timeout-minutes 45 is pinned by test/ci/workflow.test.ts:133 (toBeLessThanOrEqual(45)), so a raise is a workflow line plus an existing-test edit, both owner items by name. BA/PM asked to cut a P1 ticket (task cap-ci-timeout-ba).
