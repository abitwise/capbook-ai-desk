---
id: FEAT-023
kind: feature
epic: EPIC-004
title: "Weekly brief"
requirements: [FR-17]
source: 2026-11-27-capbook-ai-desk-design.md sections 7.3, 8
created: 2026-11-27 by BA/PM
---
# FEAT-023 Weekly brief

Epic: EPIC-004

## Value
A three-minute weekly read: price and zone moves, news bearing on a thesis, dates coming up.

## Scope
- `brief` workflow (Risk Sentinel, Research, mechanical verify), runnable unattended.
- Sourced event notes added to dossiers.
- News check skipped and stated when no web tool exists.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a week with one sourced news item bearing on a holding's thesis, **when** `brief` runs, **then** the brief names it and the dossier log has 1 new dated note with its source.

## Requirements
- Functional: FR-17
- Non-functional: none

## Dependencies
FEAT-019, FEAT-021.

## Open items
- None known.
