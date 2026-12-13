---
id: 20261213T235950Z-orchestrator-decision-7b0ae034
kind: decision
by: orchestrator
at: 2026-12-13T23:59:50Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-qe
  - 307b974c
supersedes: 
seal: sha256:4b985d2726f655a9f9017cdf92107f6417a912a5650b77ace8feefae1c4634f2
---

Routing cap128-qe -> grugops-qe-e2e. CAP-128 is In Review at 3f113aeb on `grugops/ticket-to-pr-CAP-128` (merge of main 633230d0; engineer note 307b974c: 9117/9117 twice, N=0). Verify every acceptance criterion; QE tests on new branch `grugops/qe-CAP-128` cut from 3f113aeb in your own worktree. Single-file vitest under `taskset -c 0` only: CAP-023 holds the suite lock (no full or heavy run; state that in your note). No edit to a merged test (name any as an E-line). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the ticket's risk surface, or back on FAIL; Board line; stage only your own files; retry on index.lock; `claim.js done cap128-qe`.
