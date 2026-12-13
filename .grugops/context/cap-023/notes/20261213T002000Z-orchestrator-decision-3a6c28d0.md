---
id: 20261213T002000Z-orchestrator-decision-3a6c28d0
kind: decision
by: orchestrator
at: 2026-12-13T00:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-022
  - EPIC-001
  - memory-bank/plans/tickets/CAP-023.md
supersedes: 
seal: sha256:16ceedcaca7f1ca6c9434682dc9d21dd728b98dfe48fdb48712eb7d506e0abb5
---

# Orchestrator: route CAP-023 to BA/PM for a Definition of Ready re-check (task cap-023-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep role agents busy for the next 5 hours. M0 (EPIC-001) is the Now milestone, and CAP-023 (P1) is its next compute ticket.

## Why now
The last Board note (gf-plan93, 2026-12-01) kept CAP-023 in Backlog "until CAP-022 is in flight". CAP-022 is now Done (since 2026-12-08), and A-023-1 is ruled (gf-arch85). No design item is recorded as open.

## Ask
Re-check CAP-023 against `agent-factory/checklists/definition-of-ready.md` at current local main. Fold in what CAP-022 actually shipped, such as names, error codes and the price selection, so the criteria match the code on main. If it passes, move it Backlog → Ready. If not, record exactly what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-023-ba`.

## Stop conditions
No local test runs. No code changes. A design question goes to the Architect as a recorded open item; do not decide it yourself.
