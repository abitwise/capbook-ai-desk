---
id: FEAT-024
kind: feature
epic: EPIC-004
title: "Challenger (optional)"
requirements: []
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Challenger, 18
created: 2026-11-27 by BA/PM
---
# FEAT-024 Challenger (optional)

Epic: EPIC-004

## Value
When the strategy includes single stocks, the owner can choose to hear the strongest honest case against a buy or sell.

## Scope
- Challenger role; policy setting `off`, `single_stocks`, `all`.
- Offered at `setup` and after a policy change when the strategy includes single stocks; never turned on by the desk.
- Challenge note: the three best reasons not to act and the evidence that would settle each.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** a new book, **when** `setup` completes, **then** the policy has `challenger: off` unless the owner chose otherwise.
- **Given** any run, **when** it completes, **then** the `challenger` setting changed only through an owner-approved policy-change decision.

## Requirements
- Functional: none in design section 14
- Non-functional: none

## Dependencies
FEAT-002, FEAT-010, FEAT-022.

## Open items
- No section 14 requirement id names the Challenger; it traces to design sections 6.3 and 18 (decision 9).
