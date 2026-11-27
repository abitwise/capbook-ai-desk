---
id: FEAT-022
kind: feature
epic: EPIC-004
title: "Review workflow and evidence packs"
requirements: [FR-16]
source: 2026-11-27-capbook-ai-desk-design.md sections 8, 6.3
created: 2026-11-27 by BA/PM
---
# FEAT-022 Review workflow and evidence packs

Epic: EPIC-004

## Value
A trim or sell question arrives with the evidence the owner needs, using what the desk already knows.

## Scope
- `review` workflow: Risk Sentinel, Research, optional Challenger, Compliance.
- Evidence pack for a trim or sell review that uses the dossier's thesis and pre-committed rules.
- A `HOLD`, `TRIM` or `SELL` decision draft.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a `ZONE` signal on a holding with a dossier, **when** `review` runs, **then** the evidence pack cites the dossier's pre-committed rules and the last decision on the subject, and a decision draft links the signal.

## Requirements
- Functional: FR-16
- Non-functional: none

## Dependencies
FEAT-010, FEAT-018, FEAT-021.

## Open items
- None known.
