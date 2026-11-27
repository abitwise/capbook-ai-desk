---
id: FEAT-018
kind: feature
epic: EPIC-003
title: "Risk Sentinel and monitor triage"
requirements: [FR-11, NFR-05]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Risk Sentinel, 8.3
created: 2026-11-27 by BA/PM
---
# FEAT-018 Risk Sentinel and monitor triage

Epic: EPIC-003

## Value
When the scan says something needs attention, the owner gets a short digest that says what moved, by how much, against which threshold, and what was decided last time.

## Scope
- Risk Sentinel role.
- `monitor` workflow stage 2: group signals, add dossier and history, suggest the next workflow per signal, submit a digest.
- The digest's signal list is a computed block verified on submission; the notifier refuses an unverified digest.

## Out of scope
- Weekly brief and evidence packs (FEAT-022, FEAT-023).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a digest whose signal list differs from the computed queue, **when** it is submitted, **then** it is refused and nothing is notified.
- **Given** a scan with 0 signals needing attention, **when** the daily run completes, **then** no digest is produced.
- **Given** a `HIGH` signal on a holding with no dossier or thesis, **when** the Risk Sentinel triages, **then** it hands back to the owner.

## Requirements
- Functional: FR-11
- Non-functional: NFR-05

## Dependencies
FEAT-005, FEAT-006, FEAT-015, FEAT-016.

## Open items
- None known.
