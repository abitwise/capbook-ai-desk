---
id: FEAT-013
kind: feature
epic: EPIC-002
title: "Allocator role with allocate and rebalance workflows"
requirements: [FR-07, FR-08, NFR-11]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Allocator, 8.2
created: 2026-11-27 by BA/PM
---
# FEAT-013 Allocator role with allocate and rebalance workflows

Epic: EPIC-002

## Value
New money and drift get a proposal the owner can decide on in minutes, explained by the strategy rather than by taste.

## Scope
- Allocator role.
- `allocate` workflow (contribution due or on request, any amount) and `rebalance` workflow, each through Compliance.
- Options, a recommendation and its reasons; decision drafts.
- Owner picks a mode or resolution and approves.

## Out of scope
- Research check and Challenger step inside `allocate` (EPIC-004).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a contribution due, **when** `allocate` reaches the owner, **then** the owner sees the options, the recommendation and why, the trades, weights before and after, and the `check` result.
- **Given** an option that fails `check`, **when** the Allocator submits, **then** Compliance returns `FAIL` and the option is not presented as passing.
- **Given** no option passes, **when** the Allocator runs, **then** it hands back to the owner instead of proposing.

## Requirements
- Functional: FR-07, FR-08
- Non-functional: NFR-11

## Dependencies
FEAT-009, FEAT-010.

## Open items
- None known.
