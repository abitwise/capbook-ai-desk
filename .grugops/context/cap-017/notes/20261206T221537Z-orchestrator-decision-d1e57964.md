---
id: 20261206T221537Z-orchestrator-decision-d1e57964
kind: decision
by: orchestrator
at: 2026-12-06T22:15:37.024Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/uat/UAT-CAP-017.md
  - memory-bank/plans/tickets/CAP-017.md
supersedes: 
seal: sha256:0c05b2d7c0ea62019dbd8ae662273f880a9b2ef677cd327a95624c5bf430e2bc
---

# CAP-017 UAT: accepted by the owner

Olger Oeselg (owner) replied "CAP-017 UAT accept" on 2026-12-06, for candidate 8c06b4081623135b88150bbe7d73150a3e229587, pack memory-bank/plans/uat/UAT-CAP-017.md (scenarios U1 to U12, notes d9491484, ef23695f), with its listed limitations.
- Shell used: not named in the reply (UNKNOWN - verify). The rehearsal used bash on Linux; zsh stays UNKNOWN - verify (criteria 23, 36).
- Effect: CAP-017 may merge to local main (owner rule, AGENTS.md ticket-merge exception). It merges first, before CAP-022, so CAP-022 re-presents its codes.test.ts / book.test.ts lines.
- The In UAT hold (gf-plan92) stands: CAP-017 stays In UAT until CAP-123 is on local main; it closes after the owner's push and green hosted CI.
