---
id: 20261214T082845Z-orchestrator-decision-a34d8831
kind: decision
by: orchestrator
at: 2026-12-14T08:28:45Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-qe
  - 353ccc61
supersedes: 
seal: sha256:f94f71279ddbeb346a0d8c50ffd5e108f442eb78af15c937a1996f87717731f3
---

Routing cap060-qe -> grugops-qe-e2e. CAP-060 (writer and init recovery hardening; Tech Lead f9cfdbed, senior, sum 10) is In Review at d6952244 on `grugops/ticket-to-pr-CAP-060` (engineer notes bc853225, df7df616: 23/23 new, 499/499 regression; lock-chain gate PASS 353ccc61: 9107/9107, 345 files, N=0). Verify every acceptance criterion, with mutation checks on each recovery path (fault injection at each writer/init step). QE tests on new branch `grugops/qe-CAP-060` cut from d6952244 in your own worktree (/tmp/capdesk-cap060-qe). Record `git merge-tree` against CAP-083 (bee62b88), CAP-145 (3edf5351) and integration batch 47 (grugops/integration-batch-47). Single-file vitest under `taskset -c 0` only; do not take the suite lock (chain, then batch 47); no full or heavy run. No edit to a merged test (name any as an E-line). Never `git stash`, push, or touch main. Outcome PASS/FAIL with gaps; the writer is a risk surface (NFR-10 data integrity), so on PASS move In Review -> In Security/NFR; Board line; stage only your own files; leave queue files from `claim.js done cap060-qe` to the Orchestrator.
