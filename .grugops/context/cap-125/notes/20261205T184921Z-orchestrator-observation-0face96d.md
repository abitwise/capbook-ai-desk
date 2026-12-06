---
id: 20261205T184921Z-orchestrator-observation-0face96d
kind: observation
by: orchestrator
at: 2026-12-05T18:49:21.431Z
verified_by: 
confidence: high
refs:
  - CAP-125
  - 20261204T194618Z-orchestrator-decision-beae948b
  - 20261204T200218Z-orchestrator-observation-6e2bba98
supersedes: 20261204T200218Z-orchestrator-observation-6e2bba98
seal: sha256:07847c9d6a25cce0a93f61aaa3a1017e8026b711487ea775a5181204ed20453c
---

Standalone npm test rerun from the beginning on the clean CAP-125 candidate, as the resume checkpoint 6e2bba98 required. Worktree /tmp/capdesk-cap125 was at 9e35f6adee20e3d8823d8c58d80ab36158e43ef5 with zero porcelain changes before and after. Node v26.12.1. Started 2026-12-05T18:36:16Z, exit 0: 304 of 304 test files and 8454 of 8454 tests passed in 758.31 seconds, zero skipped and zero todo. Lines 98.7 percent, statements 98.21, branches 94.96, functions 99.09. Log /tmp/cap125-evidence/npm-test-rerun.log, SHA-256 bf09f444ee9e00adb0cd6eadb219721c48919493fa483480a874f636734f6d79. With the first unfiltered run (8454 of 8454, 776.69 seconds), both full local runs named in approval beae948b have now passed on this exact SHA. The branch fast-forwards from local main 18da678. Local integration waits for the owner, because humans hold merges to main. After that, the owner pushes, and hosted CI must show both Node 26 jobs and the totals job green. CAP-125 stays In Development until integration.
