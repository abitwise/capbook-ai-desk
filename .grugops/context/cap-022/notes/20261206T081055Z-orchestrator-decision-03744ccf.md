---
id: 20261206T081055Z-orchestrator-decision-03744ccf
kind: decision
by: orchestrator
at: 2026-12-06T08:10:55.883Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 20261206T081024Z-ba-pm-decision-968f27e4
  - 20261206T081027Z-ba-pm-decision-de87b74c
supersedes: 
seal: sha256:0695e37b0d3878776a802b7b00af13d56387ceb523607ba56e3b314434525cfe
---

# Orchestrator Decision

## Request type
refinement: CAP-022 goes from In Design to Ready for Dev.

## Mode/Cadence/Checkpoints
lean, kanban. Reduced tier.

## Activated agents
None now. The next role is grugops-tech-lead, held for the owner's go.

## Why
Architect rulings fb7e9d14 and e7b1991a (SA-Q70 to SA-Q73, ADR-0017 decisions 11-14) are folded by BA/PM 968f27e4 and de87b74c, which also answer SA-Q69, SA-Q74, SA-Q78 and SA-Q79. The ticket has 32 criteria, size L (at the top of L) and priority P1. The Definition of Ready passes at main 43bc461.

## Required inputs
- A Tech Lead plan covering SA-Q75 to SA-Q77 and SA-Q80. If the Tech Lead scores it XL, the recorded split applies.
- From the owner: confirmation of SA-Q69 (default: one instrument summed across accounts), and a sign-off by name for the check.test.ts :401 message edit. Neither blocks the build start. Both must be settled before merge.

## Workflow
agent-factory/workflows/refinement.md, then ticket-to-pr.md.

## Board moves
CAP-022: In Design -> Ready for Dev. In Design is 0/2 and Ready for Dev 2/6.

## Expected notes
A Tech Lead plan note, with CAP-022 in the refs.

## Stop conditions
No pull to In Development without a Tech Lead plan. No merge without the owner's sign-off on each declared existing-test edit.

## Next action
The owner answers the open items. Then dispatch grugops-tech-lead for CAP-022 and CAP-017.
