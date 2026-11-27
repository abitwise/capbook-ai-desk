---
id: FEAT-014
kind: feature
epic: EPIC-002
title: "Monthly report"
requirements: [FR-06]
source: 2026-11-27-capbook-ai-desk-design.md sections 8.1
created: 2026-11-27 by BA/PM
---
# FEAT-014 Monthly report

Epic: EPIC-002

## Value
A monthly review the owner can read in five minutes that says what happened to last month's next actions.

## Scope
- `report` workflow (Portfolio Analyst then Compliance) for the monthly review.
- Content per design section 8.1: changes, decisions and their state, signals and resolution, last month's next actions, next actions.
- The review doubles as the period summary.

## Out of scope
- Quarterly and annual reviews (FEAT-031).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a previous monthly review with next actions, **when** the next monthly review is produced, **then** it lists each previous next action with its status, and passes `verify`.

## Requirements
- Functional: FR-06
- Non-functional: none

## Dependencies
FEAT-007, FEAT-010.

## Open items
- None known.
