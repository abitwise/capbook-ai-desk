---
id: 20261213T224350Z-orchestrator-decision-df997730
kind: decision
by: orchestrator
at: 2026-12-13T22:43:50Z
verified_by: 
confidence: high
refs:
  - CAP-112
  - cap112-dev
  - 523d340b
  - 050e6232
  - 4e367a7d
  - de47744d
supersedes: 
seal: sha256:34379383af4e3077405e22f0fcf99e76974d30e84a21b9dd40bb9f3be6f52c95
---

Routing cap112-dev -> grugops-software-engineer-mid (Tech Lead plan 523d340b). Start under owner delegation 4e367a7d; R-112-6 does not decide scope (threshold stays 2500 ms; the 2000 ms band is informational).

Branch `grugops/ticket-to-pr-CAP-112` cut from local main f71365a0 (product = 633230d0), in your own worktree /tmp/capdesk-cap112 with its own node_modules (npm ci) and a per-task scratch dir. Base counts: the Orchestrator confirms reuse of the batch 46 gate counts (340 files, 9084 tests, N=0, note de47744d), replacing the hosted 323/8804; make no base run. Reading hosted logs with `gh` is allowed (read-only).

Implement the plan's tasks (new files only, no existing-test edit; if one becomes unavoidable, name it as an E-line for the owner and do not treat it as signed). Single-file runs under `taskset -c 0`. The 2 candidate full runs need the suite lock: held now by cap128-dev3 and queued for CAP-023; if `mkdir` fails, stop and report "lock-blocked" with the candidate sha (no wait loop). Never `git stash`, never push, never touch main. Commit on your branch; planning notes/Board on grugops/planning (retry on index.lock). Note(s) in context cap-112; `claim.js done cap112-dev`.
