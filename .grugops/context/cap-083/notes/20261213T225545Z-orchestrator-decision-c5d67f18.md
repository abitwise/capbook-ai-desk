---
id: 20261213T225545Z-orchestrator-decision-c5d67f18
kind: decision
by: orchestrator
at: 2026-12-13T22:55:45Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-dev
  - a9c95d2d
  - 050e6232
  - 4e367a7d
  - de47744d
supersedes: 
seal: sha256:bf6b31c87d9dbbb33641e96bf2989092183cf93d1f19f6e436553aaa1b56c9d4
---

Routing cap083-dev -> grugops-software-engineer-mid (Tech Lead plan a9c95d2d). Start under owner delegation 4e367a7d.

Branch `grugops/ticket-to-pr-CAP-083` cut from local main (product = 633230d0), in your own worktree /tmp/capdesk-cap083 with its own node_modules (npm ci) and a per-task scratch dir. Base counts: reuse of the batch 46 gate counts (340 files, 9084 tests, N=0, note de47744d) is confirmed; make no base run.

Implement the plan; single-file runs under `taskset -c 0`. The 2 candidate full runs need the suite lock: it is held now (cap128-dev3) and queued for CAP-023, CAP-060 and CAP-112 before you; if `mkdir` fails, stop and report "lock-blocked" with the candidate sha (no wait loop). Overlap: CAP-060 (d6952244, `grugops/ticket-to-pr-CAP-060`) edits `src/core/book/versions.ts` (adds `VERSION_DIGITS_MAX`, changes `nextNumber`); keep your edit in a separate place and check `git merge-tree` against that branch before you finish, reporting any conflict. Never `git stash`, never push, never touch main. Commit on your branch; planning notes/Board on grugops/planning (retry on index.lock). Note(s) in context cap-083; `claim.js done cap083-dev`.
