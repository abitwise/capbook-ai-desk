---
id: FEAT-010
kind: feature
epic: EPIC-002
title: "Decision journal, cash labels and reconciliation"
requirements: [FR-09]
source: 2026-11-27-capbook-ai-desk-design.md sections 9.4, 8.1, 11
created: 2026-11-27 by BA/PM
---
# FEAT-010 Decision journal, cash labels and reconciliation

Epic: EPIC-002

## Value
Every action and deliberate non-action is recorded with its checks and evidence, from draft to reconciled.

## Scope
- Decision records per design section 9.4: types, required content, status flow `DRAFT` to `APPROVED` to `EXECUTED` to `RECONCILED`, with `REJECTED` and `EXPIRED` exits.
- `decision new/approve/reject/execute/reconcile`.
- Approval mode `chat` (default) and `terminal`.
- Cash labels created through a decision record.
- Reconciliation against a later position version within a tolerance.
- The `decide` workflow.
- Ask-rules on gate commands in the two adapters (design section 11).

## Out of scope
- Outcome reviews (FEAT-029).
- The `RECONCILE` signal (FEAT-015).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a decision in `DRAFT`, **when** `decision execute` is attempted, **then** it exits `2` and the record is unchanged.
- **Given** approval mode `terminal` and no interactive terminal, **when** `decision approve` runs, **then** it is refused.
- **Given** an `EXECUTED` decision and a later position version matching its trades within tolerance, **when** `decision reconcile` runs, **then** the status becomes `RECONCILED`; with a mismatch it stays `EXECUTED` and the Bookkeeper hands back to the owner.

## Requirements
- Functional: FR-09
- Non-functional: none

## Dependencies
FEAT-003, FEAT-009.

## Open items
- Reconciliation tolerance: `UNKNOWN - verify`.
