---
id: 20261206T075354Z-orchestrator-decision-4cec216f
kind: decision
by: orchestrator
at: 2026-12-06T07:53:54.441Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T075314Z-system-analyst-observation-9c06eeba
  - 20261206T074421Z-orchestrator-decision-1e426c52
supersedes: 
seal: sha256:5dde37a576a5e5b6749c530a3f075759cd622bcf2b44009ecf9d4a06cc31f101
---

# Orchestrator Decision

## Request type
refinement: CAP-022 goes from In Analysis to In Design.

## Mode/Cadence/Checkpoints
lean, kanban. Reduced tier.

## Activated agents
grugops-architect-design on task cap-022-arch. It runs alongside cap-017-arch, which may edit ADR-0006, ADR-0007 and ADR-0014. Re-read an ADR before editing it.

## Why
System Analyst notes cea16935, e626cf85 and 9c06eeba recommend In Design. SA-Q70 to SA-Q73 change the figures and breaches the owner sees, and the `--json` layout that CAP-023, CAP-027, CAP-028, CAP-030 and `verify` consume. No criterion can be written for them until they are ruled. In Design is 2/2, at its limit.

## Required inputs
The three SA notes (open questions in 9c06eeba), the ticket, FEAT-004, ADR-0002, ADR-0007, ADR-0017 and ADR-0027.

## Workflow
agent-factory/workflows/refinement.md (design stage).

## Board moves
CAP-022: In Analysis -> In Design (owner: Architect/Design). In Analysis is 0/2 and In Design 2/2.

## Expected notes
Rulings on SA-Q70 to SA-Q73 in .grugops/context/cap-022/, with CAP-022 in the refs. Anything that needs the owner is marked Needs-human.

## Stop conditions
A ruling that needs the owner. BA/PM items SA-Q69, SA-Q74, SA-Q78 and SA-Q79 wait for the rulings, so the criteria are edited in one pass. The Tech Lead items SA-Q75 to SA-Q77 and SA-Q80 go to the plan. SA-Q80 (test timeouts) may need the owner to sign the edit by name.

## Next action
Dispatch the Architect on cap-022-arch.
