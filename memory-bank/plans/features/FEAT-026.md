---
id: FEAT-026
kind: feature
epic: EPIC-005
title: "Candidate datasets, screen and fit"
requirements: [FR-21, NFR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 8.4
created: 2026-11-27 by BA/PM
---
# FEAT-026 Candidate datasets, screen and fit

Epic: EPIC-005

## Value
Ideas are ranked by the core, not by the Scout's arithmetic, and each shows what it would do to the portfolio's limits.

## Scope
- Immutable candidate datasets with a source and date per figure.
- `screen`: resolve each name to a real instrument, apply the brief's named criteria, rank survivors, list exclusions with reasons, including missing or unsourced figures.
- `fit`: what an initial position of the brief's size does to position, sector, country and currency limits; a breaching idea is marked, not hidden.

## Out of scope
- A shipped fundamentals database (non-goal).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the same candidate dataset, **when** `screen` runs twice, **then** the outputs are byte-identical.
- **Given** a row with an unsourced figure, **when** `screen` runs, **then** the row is excluded with that reason.
- **Given** a survivor that would breach a sector limit, **when** `fit` runs, **then** it is listed and marked as a breach.

## Requirements
- Functional: FR-21
- Non-functional: NFR-01

## Dependencies
FEAT-004, FEAT-025.

## Open items
- Named screening metrics and currency or period normalisation: `UNKNOWN - verify` (design section 18).
- Whether a fundamentals data adapter ships: `UNKNOWN - verify`.
