---
id: 20261213T144500Z-orchestrator-decision-1e8f3368
kind: decision
by: orchestrator
at: 2026-12-13T14:45:00Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - CAP-017
  - CAP-023
  - CAP-086
  - 20261213T105721Z-architect-design-decision-2abdd2f9
  - 20261213T105716Z-architect-design-observation-5fcc45f7
supersedes: 
seal: sha256:15a65ab0d7581f872873b1b9babe685049a86e88136fbe389e905097a0761147
---

# Orchestrator: route the R1 fold for CAP-128 to BA/PM (task cap-128-ba2)

The Architect ruled R1 (decision 2abdd2f9; commit f2e753c8). `readMaster` refuses a master that repeats an id with one FILE_MODIFIED, `file: instruments.yaml`, and a fixed message. ADR-0006, ADR-0026 and ADR-0014 are amended, with pointers in ADR-0007, ADR-0009 and ADR-0011. The Orchestrator accepts R1 as within Architect authority. R-128-1 (a read over such a master now exits 2 instead of answering with order-dependent figures) is relayed to the owner, who may still prefer R2.

## Ask
Fold R1 into CAP-128: criteria 2, 3 and 6 take the per-reader outcomes in the decision note. Add the finding that the `instruments set --dry-run` gap is closed. Record CAP-017's AMBIGUOUS_ID as a CLI-unreachable guard with the docs clause. List the existing-test edits E-1 to E-3 for the owner's sign-off. Add the condition that CAP-023 adds no test pinning which entry wins. Re-size the ticket, re-check it against the Definition of Ready, and move it Backlog → Ready if it passes. Publish notes per Workflow 16, then run `claim.js done cap-128-ba2`.

## Stop conditions
No local test runs. No code changes.
