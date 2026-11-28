---
id: FEAT-020
kind: feature
epic: EPIC-004
title: "Watchlist, valuation records and zones"
requirements: [FR-15, NFR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 9.1, 8.3
created: 2026-11-27 by BA/PM
---
# FEAT-020 Watchlist, valuation records and zones

Epic: EPIC-004

## Value
The owner knows where each price sits against an estimated intrinsic value, and hears when it crosses a level that matters.

## Scope
- `watchlist.yaml`.
- Append-only valuation records: low, mid and high intrinsic value with method and assumptions.
- Valuation tiers, margin of safety, zones (buy, hold, trim-review, sell-review).
- The `ZONE` rule; `STALE` for valuations.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a valuation and a price in the golden file, **when** `compute` runs, **then** margin of safety equals (mid minus price) divided by mid as in the golden file.
- **Given** a price that enters the buy zone, **when** `signals scan` runs, **then** exactly 1 `ZONE` signal is raised for that instrument.
- **Given** a corrected valuation, **when** it is recorded, **then** a new record exists and the earlier record is byte-identical.

## Requirements
- Functional: FR-15
- Non-functional: NFR-01

## Dependencies
FEAT-004, FEAT-015.

## Open items
- None known.
