---
id: FEAT-017
kind: feature
epic: EPIC-003
title: "End-of-day price provider"
requirements: [NFR-08]
source: 2026-11-27-capbook-ai-desk-design.md sections 10, 18
created: 2026-11-27 by BA/PM
---
# FEAT-017 End-of-day price provider

Epic: EPIC-003

## Value
Prices refresh without the owner typing them, and a failed fetch is visible rather than guessed.

## Scope
- `prices refresh` through a provider adapter; FX rates.
- `manual` always works.
- A fetch failure raises a `DATA` signal.

## Out of scope
- Intraday data (non-goal).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the provider unreachable, **when** `prices refresh` runs, **then** it exits non-zero, a `DATA` signal is raised, and stored prices are unchanged.
- **Given** a network-observed scan, **when** `prices refresh` runs, **then** the only endpoint contacted is the configured provider.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-08

## Dependencies
FEAT-004, FEAT-015.

## Open items
- Default provider: `UNKNOWN - verify` (design section 18: free, acceptable terms, ISIN or exchange-qualified symbols).
