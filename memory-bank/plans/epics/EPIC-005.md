---
id: EPIC-005
kind: epic
title: "Exploration"
milestone: M4
column: Backlog
priority: P2
features: [FEAT-025, FEAT-026, FEAT-027, FEAT-028]
requirements: [FR-13, FR-21, FR-22, FR-23, NFR-01]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M4)
created: 2026-11-27 by BA/PM
---
# EPIC-005 M4 Exploration

## Value
A steady, sourced supply of ideas that fit the strategy and the portfolio's gaps, with no passed idea resurfacing without a reason (goal G7).

## Features
- FEAT-025 Search brief and idea pipeline
- FEAT-026 Candidate datasets, screen and fit
- FEAT-027 Scout role and explore workflow
- FEAT-028 Promotion to watchlist with dossier

## Out of scope
- A shipped fundamentals database (non-goal, design section 3).
- Trade recommendations from the Scout (design section 8.4).

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the example book, single stocks enabled in the strategy, and a supplied candidate dataset
- **When** a deep scan runs twice on the same inputs, the owner promotes one idea and passes one idea, and a later price crosses the promoted idea's buy level
- **Then** the two shortlists are byte-identical, the promoted idea has a dossier and raises a `ZONE` buy-zone signal, and the passed idea is absent from the next run's shortlist.

## Requirements covered
- Functional: FR-13, FR-21, FR-22, FR-23
- Non-functional: NFR-01

## Dependencies
EPIC-004 (watchlist, dossiers, valuation, Research Analyst).

## Risks
- The Scout invents a company or a figure (design section 19).
- Exploration floods the owner with ideas (design section 19).
- Screening metric set and currency normalisation not decided: `UNKNOWN - verify`.

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P2 (first release, after the MVP).
