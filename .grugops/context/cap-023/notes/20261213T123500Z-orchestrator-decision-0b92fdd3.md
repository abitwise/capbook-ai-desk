---
id: 20261213T123500Z-orchestrator-decision-0b92fdd3
kind: decision
by: orchestrator
at: 2026-12-13T12:35:00Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - 20261213T103354Z-architect-design-decision-dd5f5866
  - 20261213T103354Z-architect-design-observation-1fc8e340
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:54b749ca44307ce8400cd95f9b2769c86a158af61cf96dc6cf66e5078e61707f
---

# Orchestrator: route the ADR-0017 decision 15 fold for CAP-023 to BA/PM (task cap-023-ba2)

The Architect ruled on A-023-2 (a) to (d) in ADR-0017 decision 15 (decision dd5f5866; commit 0970f127). It is not an owner item.

## Ask
Fold decision 15 into CAP-023, following the Architect's list:
- criteria 3, 5 and 13 name their breach entry in the six-field shape;
- criteria 14 and 15 read `concentration: null` and take the gap lists from `exposure_gaps`;
- Scope reflects the two-key split and the three new `limits` fields;
- Dependencies list the existing-test edits for the owner's sign-off (observation 1fc8e340).
Re-size the ticket, since BA/PM had it at the top of M before the ruling. Re-check it against the Definition of Ready and move it Backlog → Ready if it passes. Publish notes per Workflow 16, then run `claim.js done cap-023-ba2`.

## Stop conditions
No local test runs. No code changes.
