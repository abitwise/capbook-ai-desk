---
id: EPIC-004
kind: epic
title: "Research and valuation"
milestone: M3
column: Backlog
priority: P2
features: [FEAT-020, FEAT-021, FEAT-022, FEAT-023, FEAT-024]
requirements: [FR-14, FR-15, FR-16, FR-17, NFR-01]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M3)
created: 2026-11-27 by BA/PM
---
# EPIC-004 M3 Research and valuation

## Value
A signal on a holding arrives with its reasons attached: dossiers with dated logs, valuations and zones, and an evidence pack that leads to a logged hold, trim or sell decision (goals G4, G5).

## Features
- FEAT-020 Watchlist, valuation records and zones
- FEAT-021 Research Analyst, research packs and dossier logs
- FEAT-022 Review workflow and evidence packs
- FEAT-023 Weekly brief
- FEAT-024 Challenger (optional)

## Out of scope
- Exploration and the idea pipeline (EPIC-005).
- Outcome reviews of the decisions made here (EPIC-006).

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the example book with a holding that has a dossier, a valuation record and pre-committed rules
- **When** its price crosses into a zone and the owner runs `review` on the resulting `ZONE` signal
- **Then** the evidence pack cites the dossier's thesis and pre-committed rules, passes Compliance, and a `HOLD`, `TRIM` or `SELL` decision record exists linked to that signal.

## Requirements covered
- Functional: FR-14, FR-15, FR-16, FR-17
- Non-functional: NFR-01

## Dependencies
EPIC-002 (dossiers, journal); EPIC-003 (signal queue, `STALE`, briefs run unattended).

## Risks
- Research reads the open web: planted instructions (design section 11).
- Valuation module is owner-required in the first release (design section 18, decision 4).

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P2 (first release, after the MVP).
