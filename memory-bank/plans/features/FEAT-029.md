---
id: FEAT-029
kind: feature
epic: EPIC-006
title: "Decision outcome reviews"
requirements: [FR-18]
source: 2026-11-27-capbook-ai-desk-design.md sections 7.5, 9.4
created: 2026-11-27 by BA/PM
---
# FEAT-029 Decision outcome reviews

Epic: EPIC-006

## Value
Past decisions are looked at later, so the owner learns whether the reasoning held.

## Scope
- `CADENCE` at the policy's review ages (for example 6 and 12 months).
- Portfolio Analyst outcome review appended to the decision record: what happened, whether the reasoning held, process versus luck; figures from the core.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a decision reaching a review age in simulated time, **when** `learn` runs, **then** exactly 1 outcome review is appended to that record and its figures are computed blocks that pass `verify`.

## Requirements
- Functional: FR-18
- Non-functional: none

## Dependencies
FEAT-010, FEAT-015.

## Open items
- None known.
