---
id: 20261213T150000Z-orchestrator-decision-12def305
kind: decision
by: orchestrator
at: 2026-12-13T15:00:00Z
verified_by: 
confidence: high
refs:
  - CAP-060
  - CAP-007
  - CAP-015
  - memory-bank/plans/tickets/CAP-060.md
supersedes: 
seal: sha256:0b1ba10dbb0bdf6ab603ecaf2b0f5a548f898a99732e2e8263318c8f96135e46
---

# Orchestrator: route CAP-060 to BA/PM for a Definition of Ready re-check (task cap-060-ba)

Request type: refinement. The owner asked on 2026-12-13 to keep agents busy. CAP-060 (P2, M, writer and init recovery hardening) said it "starts once CAP-007 is merged". CAP-007 and CAP-015 are now Done. Owner risk K7 (accepted 2026-11-29, delegation ecadf64c) holds until CAP-060 lands.

## Ask
Re-check CAP-060 against `agent-factory/checklists/definition-of-ready.md` at current local main. Fold in what CAP-007, CAP-015 and the writers merged since then (CAP-082, CAP-087, CAP-097, CAP-105 and others) actually do, and drop any criterion the code already meets. If it passes, move it Backlog → Ready; Ready has room (1 of 8). Ready for Dev is full (6 of 6), so the Tech Lead plan waits for a slot. If it does not pass, record exactly what blocks it and who owns it. Publish notes per Workflow 16, then run `claim.js done cap-060-ba`.

## Stop conditions
No local test runs. No code changes. A design question goes to the Architect as a recorded open item.
