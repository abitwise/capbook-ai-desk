---
id: 20261213T153500Z-orchestrator-decision-a425ce5b
kind: decision
by: orchestrator
at: 2026-12-13T15:35:00Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - memory-bank/plans/tickets/CAP-136.md
supersedes: 
seal: sha256:fa0056a01091997fd1d310626cd1e53ed1479a44a9a4debf4608a91899caf2a1
---

# Orchestrator: route CAP-136 to BA/PM for a Definition of Ready re-check (task cap-136-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy, and the P1 and P2 planning work is drained or blocked. CAP-136 (P3, an NFR-13 unit test that every core-created layout name is Windows-safe and case-unique, ADR-0016 rule 2) has been in Backlog since 2026-12-08.

## Ask
Re-check CAP-136 against the Definition of Ready at current local main. Include the layout names that today's planned tickets add: run folders `NNNN-<workflow>` from CAP-024/ADR-0030, `src/core/adapters` outputs from CAP-039/ADR-0031, and `docs/privacy.md` from CAP-068. If it passes, move it Backlog → Ready. Otherwise record what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-136-ba`.

## Stop conditions
No local test runs. No code changes.
