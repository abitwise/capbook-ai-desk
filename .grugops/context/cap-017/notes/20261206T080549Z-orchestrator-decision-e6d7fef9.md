---
id: 20261206T080549Z-orchestrator-decision-e6d7fef9
kind: decision
by: orchestrator
at: 2026-12-06T08:05:49.703Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - 20261206T080509Z-ba-pm-decision-ca7e04ac
  - 20261206T080511Z-ba-pm-observation-437eae9f
  - 20261206T075926Z-architect-design-decision-1688c5bb
supersedes: 
seal: sha256:af99cbd915322c7acd9f1873da3e8d18d3e0e40869a245c68b4de9c0291fe71d
---

# Orchestrator Decision

## Request type
refinement: CAP-017 goes from In Design to Ready for Dev.

## Mode/Cadence/Checkpoints
lean, kanban. Reduced tier.

## Activated agents
None now. The next role is grugops-tech-lead, held for the owner's go.

## Why
Architect rulings 1688c5bb (A1-A5, in ADR-0007, ADR-0014 and ADR-0026) are folded by BA/PM ca7e04ac. The ticket has 32 criteria, size L (at the top of L) and priority P1. The Definition of Ready passes at main 43bc461. Analysis and design are recorded as typed notes.

## Required inputs
Before the cut:
- The Tech Lead re-scores and re-plans against criteria 31-35 and the extended criteria. Plan d56b6a9f predates them.
- The owner answers B2 (criterion 34, a header-only import; default: accept) and A4 (a mistyped future --as-of; default: accept for M0). Both are in note 437eae9f.

## Workflow
agent-factory/workflows/refinement.md, then ticket-to-pr.md.

## Board moves
CAP-017: In Design -> Ready for Dev. In Design is 1/2 and Ready for Dev 1/6.

## Expected notes
A Tech Lead plan note, with CAP-017 in the refs, before Ready for Dev -> In Development.

## Stop conditions
No pull to In Development until the Tech Lead plan exists and B2 is answered. The hold at In UAT until CAP-123 is on local main still applies.

## Next action
The owner answers B2 and A4. Then dispatch grugops-tech-lead for the re-score.
