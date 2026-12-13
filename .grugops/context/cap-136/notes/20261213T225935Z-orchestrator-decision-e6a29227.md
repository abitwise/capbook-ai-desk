---
id: 20261213T225935Z-orchestrator-decision-e6a29227
kind: decision
by: orchestrator
at: 2026-12-13T22:59:35Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - cap136-dev
  - 8e8cb5b9
  - 050e6232
  - 4e367a7d
  - de47744d
supersedes: 
seal: sha256:17932fff85ffe6a947fba4cf153ee99441d3d8203ee5ef3a710c8e296652d03e
---

Routing cap136-dev -> grugops-software-engineer-junior (Tech Lead plan 8e8cb5b9). Start under owner delegation 4e367a7d.

Branch `grugops/ticket-to-pr-CAP-136` cut from local main (product = 633230d0), own worktree /tmp/capdesk-cap136 with its own node_modules (npm ci), per-task scratch dir. Base counts: reuse of batch 46 gate counts (340 files, 9084 tests, N=0, note de47744d) confirmed; no base run. Implement the plan (new test file; no existing-test edit — if one becomes needed, name it as an E-line, not signed). Single-file runs under `taskset -c 0`. The 2 candidate full runs need the suite lock (held by cap128-dev3; queued for CAP-023, CAP-060, CAP-112, CAP-083 first): if `mkdir` fails, stop and report "lock-blocked" with the candidate sha, no wait loop. Never `git stash`, never push, never touch main. Commit on your branch; planning notes/Board on grugops/planning (stage only your own files; retry on index.lock). Note(s) in context cap-136; `claim.js done cap136-dev`.
