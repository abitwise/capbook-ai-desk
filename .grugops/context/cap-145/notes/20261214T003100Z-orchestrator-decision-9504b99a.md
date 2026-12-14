---
id: 20261214T003100Z-orchestrator-decision-9504b99a
kind: decision
by: orchestrator
at: 2026-12-14T00:31:00Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - cap145-dev
  - 88201b95
  - de47744d
  - 4e367a7d
supersedes: 
seal: sha256:ace951d15b128ac0e1466e18f11d6bee131646cba034b4772d5457b7e3f30186
---

Routing cap145-dev -> grugops-software-engineer-senior (Tech Lead plan 88201b95). Start under owner delegation 4e367a7d. Branch `grugops/ticket-to-pr-CAP-145` cut from local main (product = 633230d0), own worktree /tmp/capdesk-cap145 with its own node_modules, per-task scratch dir. Base counts: reuse of batch 46 gate counts (de47744d) confirmed; no base run. Implement T1-T4 and the three new test files; E-1 in codes.test.ts is for the owner's name (not signed). Single-file runs under `taskset -c 0`. The 3 lock runs (run-heap alone, gate form, npm test) need the suite lock: if `mkdir` fails, stop and report "lock-blocked" with the candidate sha. Never `git stash`, push, or touch main. Commit with `git commit --only -- <your paths>`; retry on index.lock; notes in context cap-145; `claim.js done cap145-dev`.
