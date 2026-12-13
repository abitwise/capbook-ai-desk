---
id: 20261213T224345Z-orchestrator-decision-3f61f0af
kind: decision
by: orchestrator
at: 2026-12-13T22:43:45Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - cap060-dev
  - f9cfdbed
  - 050e6232
  - 4e367a7d
  - de47744d
supersedes: 
seal: sha256:2f439c67d824dc9d346d59de0286fa327310bbd96f7410d47549493cc90a3cbc
---

Routing cap060-dev -> grugops-software-engineer-senior (Tech Lead plan f9cfdbed). Start under owner delegation 4e367a7d.

Branch `grugops/ticket-to-pr-CAP-060` cut from local main f71365a0 (product = 633230d0), in your own worktree /tmp/capdesk-cap060 with its own node_modules (npm ci) and a per-task scratch dir. Base counts: the Orchestrator confirms reuse of the batch 46 gate counts (340 files, 9084 tests, N=0, note de47744d) on this code-identical tree; make no base run.

Implement the plan's tasks; single-file runs under `taskset -c 0` while developing. The 2 candidate full runs need the suite lock (AGENTS.md: mkdir, owner file, EXIT trap). The lock is held now by cap128-dev3 and is queued next for CAP-023: if `mkdir` fails, stop and report "lock-blocked" with the candidate sha (do not wait in a loop); the Orchestrator re-dispatches the lock runs. Overlap: CAP-086 edits `git.ts` and `writer.ts` (different functions; keep the new helper away from `headBlobWithin`'s location as the plan says); CAP-083 edits `versions.ts` in parallel on its own branch. Never `git stash`, never push, never touch main. Commit on your branch; planning notes/Board on grugops/planning (retry on index.lock). Note(s) in context cap-060; `claim.js done cap060-dev`.
