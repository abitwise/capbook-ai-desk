---
id: 20261214T075720Z-orchestrator-decision-3051edd9
kind: decision
by: orchestrator
at: 2026-12-14T07:57:20Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - cap133-qe
  - d92a9685
supersedes: 
seal: sha256:503d2ca9b5ff6181ef26caa76689a214c0a27de1c3558b237ca84526fa212310
---

Routing cap133-qe -> grugops-qe-e2e. CAP-133 is In Review at 1c0c6359 on `grugops/ticket-to-pr-CAP-133` (engineer notes 4a0425b0, f6793db1; lock-chain gate PASS d92a9685: 9086/9086, N=0). Verify every acceptance criterion, including that the structural test fails by name under the mutations the ticket names. QE tests (if any) on new branch `grugops/qe-CAP-133` cut from 1c0c6359 in your own worktree (/tmp/capdesk-cap133-qe). Single-file vitest under `taskset -c 0` only; the suite lock is held by the overnight chain and then batch 47, do not take it, no full or heavy run (state that in your note). No edit to a merged test (name any as an E-line). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the risk surface, or back on FAIL; Board line; stage only your own files (`git add` new paths, then `git commit --only -- <paths>`); retry on index.lock; `claim.js done cap133-qe`.
