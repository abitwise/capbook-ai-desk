---
id: FEAT-009
kind: feature
epic: EPIC-002
title: "Allocation and rebalancing solvers with constraint check"
requirements: [FR-07, FR-08, NFR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 10.2, 9.1
created: 2026-11-27 by BA/PM
---
# FEAT-009 Allocation and rebalancing solvers with constraint check

Epic: EPIC-002

## Value
Every proposal the owner sees already passes every constraint and names only instruments the policy or the owner named.

## Scope
- `allocate --amount` in three modes: policy-first, split, hold.
- `rebalance`: deltas to target, cash first, sell only if needed; minimum trade size, `exclude`, `no_sell`, maximum turnover.
- Sleeve vehicles; "instrument to be chosen" when a sleeve names none.
- `check <plan-or-decision>` before and after.
- Documented rounding; golden-file and property tests.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** any generated portfolio and policy in the property-test set, **when** a solver returns a proposal, **then** 0 proposals breach a position cap or the cash floor.
- **Given** a sleeve with no vehicles, **when** `allocate` runs, **then** it returns a sleeve-level amount marked "instrument to be chosen" and names no instrument.
- **Given** a drift breach that available cash can close, **when** `rebalance` runs, **then** the proposal contains 0 sells and its turnover is at most `max_turnover`.

## Requirements
- Functional: FR-07, FR-08
- Non-functional: NFR-01

## Dependencies
FEAT-004.

## Open items
- None known.
