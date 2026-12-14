---
id: 20261214T075730Z-orchestrator-decision-53558ed8
kind: decision
by: orchestrator
at: 2026-12-14T07:57:30Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - cap136-qe
  - 3e161d35
supersedes: 
seal: sha256:72289f483402967aa50e75bfc777f13842ff46929410582520829ece0b563c5f
---

Routing cap136-qe -> grugops-qe-e2e. CAP-136 is In Review at 5b168f35 on `grugops/ticket-to-pr-CAP-136` (engineer notes a1149ec8, 14417f68, 84cbb887, 95141dd3, claim aa101d81; lock-chain gate PASS 3e161d35: 9087/9087, N=0). Verify every acceptance criterion, including the NFR-13 evidence update and that the test turns red on a non-Windows-safe or case-colliding name. QE tests (if any) on new branch `grugops/qe-CAP-136` cut from 5b168f35 in your own worktree (/tmp/capdesk-cap136-qe). Single-file vitest under `taskset -c 0` only; the suite lock is held by the overnight chain and then batch 47, do not take it, no full or heavy run (state that in your note). No edit to a merged test (name any as an E-line). Resolve the engineer's claim aa101d81 if it is in QE's remit. Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the risk surface, or back on FAIL; Board line; stage only your own files (`git add` new paths, then `git commit --only -- <paths>`); retry on index.lock; `claim.js done cap136-qe`.
