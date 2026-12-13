---
id: 20261213T002000Z-orchestrator-decision-bb6fbaa1
kind: decision
by: orchestrator
at: 2026-12-13T00:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-022
  - CAP-007
  - CAP-009
  - CAP-010
  - CAP-015
  - EPIC-001
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:83e9ea1247adc9296331800d9724169bec1a9d73e8a59c350bcc5df0385386a0
---

# Orchestrator: route CAP-024 to BA/PM for a Definition of Ready re-check (task cap-024-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep role agents busy for the next 5 hours. M0 (EPIC-001) is the Now milestone. CAP-024 (P1, run manifests) unblocks CAP-025, CAP-026 and the run-scoped work after them.

## Why now
CAP-024's listed dependencies (CAP-007, CAP-009, CAP-010, CAP-015 and CAP-022 for the price selection id) are all Done on the board or in the Done archive. `UNKNOWN - verify` for each one at current local main.

## Ask
Re-check CAP-024 against `agent-factory/checklists/definition-of-ready.md` at current local main. Fold in what the dependencies actually shipped, such as the price selection id from CAP-022 and the config schema from CAP-007. If it passes, move it Backlog → Ready. If not, record exactly what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-024-ba`.

## Stop conditions
No local test runs. No code changes. A design question goes to the Architect as a recorded open item; do not decide it yourself.
