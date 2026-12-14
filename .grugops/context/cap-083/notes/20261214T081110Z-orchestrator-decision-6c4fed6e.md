---
id: 20261214T081110Z-orchestrator-decision-6c4fed6e
kind: decision
by: orchestrator
at: 2026-12-14T08:11:10Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-qe
  - 1dec65f7
supersedes: 
seal: sha256:37979d18755d361cee2df1178ea07dd4f249cacdded2c77be2c605a968fa6181
---

Routing cap083-qe -> grugops-qe-e2e. CAP-083 is In Review at 78e02bd8 on `grugops/ticket-to-pr-CAP-083` (engineer notes c74fb176, 732fa4cf; lock-chain gate PASS 1dec65f7: 9087/9087, N=0). Verify every acceptance criterion (positions diff keeps the second reference's count problem: 402 errors, not 401). QE tests on new branch `grugops/qe-CAP-083` cut from 78e02bd8 in your own worktree (/tmp/capdesk-cap083-qe). Earlier finding: CAP-083 merges clean with CAP-060; confirm by `git merge-tree` and record it. Single-file vitest under `taskset -c 0` only; do not take the suite lock (overnight chain, then batch 47); no full or heavy run (state that in your note). No edit to a merged test (name any as an E-line). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the risk surface (R62-2 is a security-origin risk id), or back on FAIL; Board line; stage only your own files (`git add` new paths, then `git commit --only -- <paths>`); retry on index.lock; `claim.js done cap083-qe`.
