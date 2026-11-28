---
id: EPIC-002
kind: epic
title: "Allocations, journal and dossiers"
milestone: M1
column: Backlog
priority: P1
features: [FEAT-009, FEAT-010, FEAT-011, FEAT-012, FEAT-013, FEAT-014, FEAT-041]
requirements: [FR-01, FR-06, FR-07, FR-08, FR-09, FR-14, FR-20, NFR-01, NFR-11]
source: 2026-11-27-capbook-ai-desk-design.md section 17 (M1)
created: 2026-11-27 by BA/PM
---
# EPIC-002 M1 Allocations, journal and dossiers

## Value
Delivers the first decision the owner acts on: a contribution proposal that passes every constraint, recorded from draft to reconciled (goals G2, G4, G6).

## Features
- FEAT-009 Allocation and rebalancing solvers with constraint check
- FEAT-010 Decision journal, cash labels and reconciliation
- FEAT-011 Owner inbox
- FEAT-012 Owner-stated holding dossiers
- FEAT-013 Allocator role with allocate and rebalance workflows
- FEAT-014 Monthly report
- FEAT-041 Setup interview path (added 2026-11-27 by BA/PM for owner decision 15; ticket CAP-044)

## Out of scope
- Signal rules and monitoring (EPIC-003).
- Dossier event logs, valuations and research (EPIC-004).
- Outcome reviews and lessons (EPIC-006).

## Exit criterion
Taken from design section 17, restated as observable outcomes.

- **Given** the example book with a contribution amount due
- **When** the owner runs `allocate`, approves one option, reports its execution, and runs `update` with a position file that matches the executed trades
- **Then** the decision record reaches status `RECONCILED`, and the next monthly review lists that decision with status `RECONCILED` and passes `verify` (exit 0).

## Requirements covered
- Functional: FR-01 (interview path, FEAT-041), FR-06, FR-07, FR-08, FR-09, FR-14, FR-20
- Non-functional: NFR-01, NFR-11

## Dependencies
EPIC-001 (book, positions, compute, context packs, verify, M0 kit).

## Risks
- Reconciliation tolerance is not set in the design: `UNKNOWN - verify`.
- Approval in `chat` mode depends on prose discipline; the `terminal` mode and ask-rules are the stronger options (design section 11).

## Size and priority
Not sized: an epic is split into tickets and sized there (Workflow 03, Workflow 07). Priority P1 (MVP slice).
