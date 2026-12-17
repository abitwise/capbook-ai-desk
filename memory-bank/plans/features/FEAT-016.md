---
id: FEAT-016
kind: feature
epic: EPIC-003
title: "Capability profiles"
requirements: [NFR-04]
source: 2026-11-27-capbook-ai-desk-design.md sections 10.4
created: 2026-11-27 by BA/PM
---
# FEAT-016 Capability profiles

Epic: EPIC-003

## Value
An unattended run cannot change positions, the strategy or a decision.

## Scope
- Profiles `interactive`, `monitor`, `readonly` per design section 10.4.
- `run start --profile`; the most restrictive of pinned and given profile applies.

## Out of scope
- Nothing beyond the epic's out-of-scope list.

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** every mutating command in the `monitor` deny list, **when** each is attempted under `monitor` and under `readonly`, **then** 100% are refused and the book is unchanged.
- **Given** a run pinned to `monitor`, **when** a command passes `--profile interactive`, **then** `monitor` still applies.

## Requirements
- Functional: none in design section 14
- Non-functional: NFR-04

## Dependencies
FEAT-001, FEAT-010, FEAT-015.

## Open items
- ~~None known.~~ (gf-plan69) The `monitor` profile refuses every `ledger adopt`. This is CAP-097 Security/NFR R-S3, recorded as a carried condition on EPIC-003, and the ticket cut from this feature makes it a criterion.
- (cap026-ba3) **Carried condition (CAP-026 S26-3; Architect ruling da1cf298 point 5).** Before or with the first ticket that can pin a run to a profile other than `interactive`, the guarded writer's profile check uses the most restrictive of `--profile` and the pinned profile, for every write. The design pass says whether the pin comes from the run `--run` names or from the open run (ADR-0013 expects concurrent runs to be revisited in M2), and what an unreadable manifest gives. The ticket cut from this feature makes it a criterion. In M0 no run can have another pin: `run start --profile readonly` is refused.
