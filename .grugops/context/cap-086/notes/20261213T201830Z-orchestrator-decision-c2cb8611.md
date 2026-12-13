---
id: 20261213T201830Z-orchestrator-decision-c2cb8611
kind: decision
by: orchestrator
at: 2026-12-13T20:18:30Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-ba-heap
  - 35047c8e
  - NFR-15
supersedes: 
seal: sha256:e01c960d91c6bbd8afe74a048e79a7b128328d64dae0c771e8d0d507c68f18ec
---

Routing cap086-ba-heap -> grugops-ba-pm.

Cut the follow-up the Architect proposed in note 35047c8e: a new ticket "NFR-15 for `ledger adopt`, prices class" (next free CAP number; CAP-141 is the latest I know of). Size S, test only, Backlog, depends on CAP-086 merged, on the M0 exit path; criteria from the note's cases 1 and 2, pass rule and abort route (abort goes to the Architect as an NFR-15 finding, never a test edit). Include the Architect's draft NFR-15 "Applies to" line as a criterion that needs the owner's approval before it is applied; do NOT edit NFR-15.md. Do not start or score it.

Planning files only (ticket file, board.md Backlog row, a Board-notes line on CAP-086 naming the follow-up). No code, no test runs, no `git stash`, no push, no main fast-forward. Note in context cap-086; commit on grugops/planning; `node tools/grugops/claim.js done cap086-ba-heap`.
