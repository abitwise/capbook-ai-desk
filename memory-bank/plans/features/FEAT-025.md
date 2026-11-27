---
id: FEAT-025
kind: feature
epic: EPIC-005
title: "Search brief and idea pipeline"
requirements: [FR-22, FR-13]
source: 2026-11-27-capbook-ai-desk-design.md sections 8.4
created: 2026-11-27 by BA/PM
---
# FEAT-025 Search brief and idea pipeline

Epic: EPIC-005

## Value
The desk remembers every idea it looked at and why, so it never re-argues a settled name.

## Scope
- Search brief: machine part in the policy's `sourcing` block, prose part written by the Strategist and confirmed by the owner.
- Pipeline states `LEAD`, `SHORTLISTED`, `PROMOTED`, `PARKED` (with re-check date), `PASSED` (with reason); every move records a reason.
- `idea add/shortlist/promote/park/pass`.
- `CADENCE` for a parked idea's re-check date.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an idea moved without a reason, **when** the move is attempted, **then** it exits `2`.
- **Given** a passed idea whose reason still holds, **when** the next run builds its shortlist, **then** the idea is absent.
- **Given** a parked idea whose re-check date has arrived, **when** `signals scan` runs, **then** a `CADENCE` signal names it.

## Requirements
- Functional: FR-22, FR-13
- Non-functional: none

## Dependencies
FEAT-002, FEAT-015.

## Open items
- None known.
