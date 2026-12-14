---
id: 20261214T075710Z-orchestrator-decision-9db5c334
kind: decision
by: orchestrator
at: 2026-12-14T07:57:10Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-qe
  - f48355af
supersedes: 
seal: sha256:c34827cd6fa5021b986127b54945331168bf3bcf97c9bf4d7db617e0ce486351
---

Routing cap023-qe -> grugops-qe-e2e. CAP-023 is In Review at baa7e488 on `grugops/ticket-to-pr-CAP-023` (merge of main 13df09c3; engineer note f48355af: heavy runs green, 1280 MiB headroom copy green, two full runs 9124/9124, N=0). Verify every acceptance criterion; QE tests on new branch `grugops/qe-CAP-023` cut from baa7e488 in your own worktree (/tmp/capdesk-cap023-qe). Single-file vitest under `taskset -c 0` only: the suite lock is held by the overnight candidate chain and then integration batch 47 (no full or heavy run; state that in your note). Do not take the lock. No edit to a merged test (name any as an E-line; E-1..E-5 already planned and await the owner). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; move In Review -> In Security/NFR or Ready for UAT per the ticket's risk surface, or back on FAIL; Board line; stage only your own files (`git add` new paths, then `git commit --only -- <paths>`); retry on index.lock; `claim.js done cap023-qe`. Note: CAP-128 QE gap G-3 needs CAP-023 and CAP-128 in one tree; record whether it applies but do not resolve it.
