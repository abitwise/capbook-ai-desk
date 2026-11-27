---
id: FEAT-030
kind: feature
epic: EPIC-006
title: "Lessons, threshold and profile proposals"
requirements: [FR-19]
source: 2026-11-27-capbook-ai-desk-design.md sections 7.5, 7.1
created: 2026-11-27 by BA/PM
---
# FEAT-030 Lessons, threshold and profile proposals

Epic: EPIC-006

## Value
What the desk learns reaches the agents only after the owner agrees.

## Scope
- `lesson propose/confirm/retire`; `profile propose/confirm`; threshold-change proposals as policy-change decisions.
- A cap on active lessons; older ones merged or retired.
- Confirmed lessons enter the packs of the roles they concern.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a proposed lesson, **when** the owner has not confirmed it, **then** it appears in 0 context packs.
- **Given** the owner confirms a lesson tagged for allocation, **when** the Allocator's next pack is built, **then** it contains that lesson.

## Requirements
- Functional: FR-19
- Non-functional: none

## Dependencies
FEAT-005, FEAT-029.

## Open items
- Active-lesson cap value: `UNKNOWN - verify`.
