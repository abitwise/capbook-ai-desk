---
id: 20261213T151000Z-orchestrator-decision-b6d9b167
kind: decision
by: orchestrator
at: 2026-12-13T15:10:00Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-089
  - 20261213T110125Z-architect-design-decision-fc16dd6d
supersedes: 
seal: sha256:76b8929e6d082dbdde58c2a6eff1e8b646dea7cf7e4dc617114960eb68d6f847
---

# Orchestrator: route the D-086-1 fold for CAP-086 to BA/PM (task cap-086-ba3)

The Architect ruled D-086-1 option A (fail closed) and confirmed P-2 in an ADR-0011 amendment (decision fc16dd6d; commit 762b651f). There is no owner item.

## Ask
Fold the ruling into CAP-086, which stays in Ready for Dev:
- add criterion 11 (g) as the Tech Lead worded it, with the scan's message and hint;
- change criterion 11 (f) so that each of its two prices files holds at least one close, with the scan's FILE_MODIFIED as its error;
- add the finding-first rule and the empty-`closes` rule to the Scope bullet on the master fault.
Add the Architect's extra cases to Test notes: an FX-only file accepted while the master edit is pending, the P-2 fixture built with the test write helpers, and the possible QE case for a currency change by `instruments set` (UNKNOWN - verify). Add one Board note to CAP-089 saying it inherits the finding rule. Publish notes per Workflow 16, then run `claim.js done cap-086-ba3`. Do not move the board column.

## Stop conditions
No local test runs. No code changes.
