---
id: FEAT-031
kind: feature
epic: EPIC-006
title: "Periodic reviews, roll-ups and the learn workflow"
requirements: [FR-06, NFR-07]
source: 2026-11-27-capbook-ai-desk-design.md sections 7.3, 7.5, 8.1
created: 2026-11-27 by BA/PM
---
# FEAT-031 Periodic reviews, roll-ups and the learn workflow

Epic: EPIC-006

## Value
Quarterly and annual reviews add process health, and roll-ups keep older periods small.

## Scope
- Quarterly and annual reviews with process health (share of trades with a decision record, dossier and valuation age, gate failures, unresolved unknowns).
- Signal-quality review and pipeline review.
- Roll-up chain: month, quarter, year; packs carry recent items in full and older periods as summaries.
- The `learn` workflow.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a quarter end in simulated time, **when** `report` and `learn` run, **then** a quarterly review exists that passes `verify` and reports each process-health measure.
- **Given** a book older than one year, **when** any pack is built, **then** periods older than the roll-up window appear only as their summaries.

## Requirements
- Functional: FR-06
- Non-functional: NFR-07

## Dependencies
FEAT-014, FEAT-029, FEAT-030.

## Open items
- None known.
