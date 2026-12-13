---
id: 20261213T112000Z-orchestrator-decision-68ab7a95
kind: decision
by: orchestrator
at: 2026-12-13T11:20:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-025
  - CAP-026
  - 20261213T102111Z-architect-design-decision-83da34e3
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
supersedes: 
seal: sha256:4027d9b8b7731025982c846c8e1b00bc69951b047b01584c4b811ae773623ca0
---

# Orchestrator: route the ADR-0030 fold for CAP-024 to BA/PM (task cap-024-ba2); owner item M1 relayed to the owner

The Architect answered A1 to A4 in ADR-0030 (decision 83da34e3; commit 9cfb405f). Decisions 1 to 6 are accepted. Decision 7, a size check on manifest writes, is owner question M1. The Architect recommends option A. M1 does not block Ready: if the owner approves later, a follow-up ticket adds the check.

The Orchestrator accepts the Architect's two additions, `RUN_NOT_FOUND` and the `--workflow` value list, as within the ADR rules: no `run` command is on main, and both close a path-building risk. They are not escalated. The owner may overrule.

## Ask
Fold ADR-0030 into CAP-024 following its Consequences section: criterion 7's additions, and one criterion each for the prices read fault, the order case, the unlistable `runs/`, `RUN_NOT_FOUND` with a malformed id, the `--workflow` list and the reader faults. Add the NFR-15 measurement for `run start`. Re-size the ticket (size is `UNKNOWN - verify`) and re-check it against the Definition of Ready. Record M1 as an open owner item that does not block. Add a Board note to CAP-025 and CAP-026 saying they need aligning to `RUN_NOT_FOUND` and the new reader. Do not re-cut those two tickets here. Publish notes per Workflow 16, then run `claim.js done cap-024-ba2`.

## Stop conditions
No local test runs. No code changes.
