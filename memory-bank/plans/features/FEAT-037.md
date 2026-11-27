---
id: FEAT-037
kind: feature
epic: EPIC-008
title: "Remaining strategy presets"
requirements: [FR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 9.1
created: 2026-11-27 by BA/PM
---
# FEAT-037 Remaining strategy presets

Epic: EPIC-008

## Value
Owners start from a preset close to their own strategy.

## Scope
- Remaining presets (for example passive core, core plus value satellite, income).

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** each shipped preset, **when** `setup` runs from it, **then** the resulting policy passes `policy validate`.

## Requirements
- Functional: FR-01
- Non-functional: none

## Dependencies
FEAT-002.

## Open items
- The final preset list: `UNKNOWN - verify` (design gives examples only).
