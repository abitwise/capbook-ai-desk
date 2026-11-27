---
id: FEAT-032
kind: feature
epic: EPIC-006
title: "Simulated-time evaluation"
requirements: [NFR-07]
source: 2026-11-27-capbook-ai-desk-design.md sections 15
created: 2026-11-27 by BA/PM
---
# FEAT-032 Simulated-time evaluation

Epic: EPIC-006

## Value
Proves that a year of use builds the records the design promises and that a three-year book stays loadable.

## Scope
- Scripted simulated year on the example book: 12 monthly cycles, a price shock, a drift breach, a reconciliation mismatch.
- Check of the records in design section 7.4 and of notification timing.
- Core-only run of three simulated years with generated records, checking pack budgets.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the scripted simulated year, **when** it completes, **then** every record listed in design section 7.4 up to Year 1 exists and notifications match the expected list exactly.
- **Given** three simulated years of generated records, **when** every role's pack is built, **then** each is within its budget.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-07

## Dependencies
FEAT-005, FEAT-031.

## Open items
- None known.
