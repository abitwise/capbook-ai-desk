---
id: FEAT-011
kind: feature
epic: EPIC-002
title: "Owner inbox"
requirements: [FR-20]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Desk Lead, 7.1
created: 2026-11-27 by BA/PM
---
# FEAT-011 Owner inbox

Epic: EPIC-002

## Value
The owner never has to ask "so what do I need to do?".

## Scope
- `capdesk inbox`: signals needing attention, drafts awaiting approval, unknowns, questions for the owner, due items.
- Items leave when handled.
- The inbox in the Desk Lead's context pack.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** 1 draft decision and 2 unresolved unknowns, **when** `capdesk inbox` runs, **then** it lists exactly 3 items.
- **Given** that state, **when** the owner approves the draft, **then** the inbox lists exactly 2 items.

## Requirements
- Functional: FR-20
- Non-functional: none

## Dependencies
FEAT-003, FEAT-010.

## Open items
- None known.
