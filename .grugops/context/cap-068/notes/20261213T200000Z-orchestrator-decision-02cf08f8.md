---
id: 20261213T200000Z-orchestrator-decision-02cf08f8
kind: decision
by: orchestrator
at: 2026-12-13T20:00:00Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - cap068-ba-followup
  - src/core/book/scan.ts
  - src/core/book/writer.ts
supersedes: 
seal: sha256:3e6f43a4b3afcf8357c613057f2d2ec0bf5b6e0db2d2b49db28d893457d8a23c
---

Routing cap068-ba-followup -> grugops-ba-pm.

QE observation 037456fa (CAP-068): error hints saying "restore it from git" (`scan.ts:55`, `writer.ts:287` per the note; check the real paths on main) assume the book is in git, which docs/privacy.md (CAP-068, W-2) no longer promises. Place this follow-up: find whether an existing Backlog or Ready ticket already owns error-hint wording; if so, add it there as a criterion with a Board-notes line; if not, propose a new small ticket (draft in memory-bank/plans/tickets/ with the next free CAP number, status Backlog, testable criteria, and a line in board.md Backlog). Do not start it, do not score it. Planning files only; no code, no test runs, no `git stash`, no push, no main fast-forward. Commit on grugops/planning, publish a note in context cap-068, then `node tools/grugops/claim.js done cap068-ba-followup`.
