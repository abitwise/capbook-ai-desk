---
id: 20261213T140000Z-orchestrator-decision-f5cb5997
kind: decision
by: orchestrator
at: 2026-12-13T14:00:00Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - CAP-008
  - CAP-009
  - CAP-015
  - CAP-006
  - memory-bank/plans/tickets/CAP-068.md
supersedes: 
seal: sha256:27fd11ac4dbe256f000057f88ebab831db49161b36b0b39ae718a5f9cd9aefdc
---

# Orchestrator: route CAP-068 (privacy page) to BA/PM for a Definition of Ready re-check (task cap-068-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy. CAP-068 (P2, S) is the user-docs privacy page: what reaches the model provider, permanent book history, pushing and removal. It is on the M0 release path. Its listed dependencies, CAP-015, CAP-008, CAP-006 and CAP-009, are all Done.

## Ask
Re-check CAP-068 against `agent-factory/checklists/definition-of-ready.md` at current local main. Settle the CAP-009 conditional in Dependencies: CAP-009 is merged, so criterion 4 measures the M0 write path with the pending-edit check. Fold in what the shipped code actually does (doctor, versions and heads, step 2a), and note any open risk items on the page's subject (for example G4 and S-053-1). If it passes, move it Backlog → Ready. If not, record exactly what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-068-ba`.

## Stop conditions
No local test runs. No code or docs changes beyond planning files; the page itself is the engineer's work.
