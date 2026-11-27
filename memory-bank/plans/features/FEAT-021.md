---
id: FEAT-021
kind: feature
epic: EPIC-004
title: "Research Analyst, research packs and dossier logs"
requirements: [FR-14, FR-16]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Research Analyst, 8.3
created: 2026-11-27 by BA/PM
---
# FEAT-021 Research Analyst, research packs and dossier logs

Epic: EPIC-004

## Value
The desk knows each holding well enough for the owner to decide, and that knowledge is dated and sourced.

## Scope
- Research Analyst role; `research` workflow.
- Research packs with cited sources and dates, and what would change the view.
- Dossier dated append-only log; thesis-check results.
- Valuation and watchlist proposals.
- `THESIS` signal proposals, labelled agent judgement, capped at `MED` unless the owner confirms.
- No-web fallback, stated in the output.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a research pack, **when** Compliance reviews it, **then** every external fact carries a source and a date.
- **Given** a `THESIS` proposal at `HIGH` without owner confirmation, **when** it is submitted, **then** it is stored at `MED` or refused.

## Requirements
- Functional: FR-14, FR-16
- Non-functional: none

## Dependencies
FEAT-012, FEAT-020.

## Open items
- None known.
