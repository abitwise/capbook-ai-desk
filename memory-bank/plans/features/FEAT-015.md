---
id: FEAT-015
kind: feature
epic: EPIC-003
title: "Signal rules, queue and rules scan"
requirements: [FR-10, FR-12, FR-13, FR-14, NFR-05, NFR-06]
source: 2026-11-27-capbook-ai-desk-design.md sections 8.3, 9.3
created: 2026-11-27 by BA/PM
---
# FEAT-015 Signal rules, queue and rules scan

Epic: EPIC-003

## Value
A token-free daily scan that raises a signal only when something needs the owner's attention.

## Scope
- Rules `DRIFT`, `CASH_FLOOR`, `CASH_EXCESS`, `POSITION_CAP`, `CONCENTRATION`, `PRICE_MOVE`, `STALE`, `NO_THESIS`, `CADENCE`, `RECONCILE`, `DATA`, each a pure function with a stable id, thresholds and severity mapping.
- Signal queue: fingerprint, severity, status flow per design section 9.3, "needs attention" in three cases only.
- `signals scan` (exit `10` on attention at or above configured severity), `signals list`, `ack`, `defer`, `dismiss` with a reason.
- `CADENCE` signals from the policy cadences, with or without a scheduler.

## Out of scope
- `ZONE` and `THESIS` (FEAT-020, FEAT-021).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** an unchanged book, **when** `signals scan` runs twice in a row, **then** the queue is identical and 0 signals need attention on the second run.
- **Given** a signal at or above the configured severity that is new, **when** `signals scan` runs, **then** it exits `10`; with none needing attention it exits `0`.
- **Given** `signals dismiss` without a reason, **when** it runs, **then** it exits `2` and the signal is unchanged.
- **Given** a cadence date that has passed and no scheduler, **when** the owner next runs any workflow, **then** a `CADENCE` signal is in the inbox.
- **Given** a daily scan, **when** it completes, **then** 0 model tokens were used.

## Requirements
- Functional: FR-10, FR-12, FR-13, FR-14
- Non-functional: NFR-05, NFR-06

## Dependencies
FEAT-004, FEAT-010, FEAT-012.

## Open items
- Severity mapping per rule and default thresholds: `UNKNOWN - verify` (design section 18, left to the builder).
