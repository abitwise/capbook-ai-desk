---
id: FEAT-002
kind: feature
epic: EPIC-001
title: "Policy, strategy and setup"
requirements: [FR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 6.3 Strategist, 8, 9.1
created: 2026-11-27 by BA/PM
---
# FEAT-002 Policy, strategy and setup

Epic: EPIC-001

## Value
The owner starts from a preset or an interview and ends with a confirmed policy, strategy digest and owner profile.

## Scope
- Policy schema v1 per design section 9.1; `policy validate`, `policy show`.
- `strategy.md`, the one-page strategy digest, owner profile draft and confirmation.
- Instrument master with exactly one sleeve per instrument.
- One strategy preset.
- Strategist role; the `setup` workflow (owner confirms policy, profile and positions).

## Out of scope
- Remaining presets (FEAT-037).
- The Challenger question at setup (FEAT-024).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the shipped preset, **when** the owner completes `setup` and confirms, **then** `policy.yaml` passes `capdesk policy validate` (exit 0), and the strategy digest and owner profile exist with owner-confirmed status.
- **Given** a policy whose sleeve targets do not sum to 1.0, **when** `capdesk policy validate` runs, **then** it exits `2` and the message names the `sleeves` targets.
- **Given** a confirmed policy, **when** the Compliance Checker reviews it, **then** every policy field cites the strategy sentence it comes from (Strategist bar, design section 6.3).

## Requirements
- Functional: FR-01
- Non-functional: none

## Dependencies
FEAT-001.

## Open items
- None known.


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0006 and ADR-0007. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`. The owner-confirmation rules are in the gf-analysis decision note on M0 confirmation._

`setup` flow (design 8: Strategist → Bookkeeper → Compliance; owner gates: policy/digest/profile, then positions).
Preconditions: kit and adapter installed (ADR-0005); `capdesk` runs; a target directory. What the M0 "example book" is: SA-Q2.
1. The owner starts `setup` (`capdesk-setup` skill, or a plain request the Desk Lead routes).
2. No book yet: `init` runs first, then `run start --workflow setup --dispatch <mode>`. The manifest lives in the book, so `init` must come first.
3. The Strategist reads its pack (`context strategist --workflow setup --run <id>`). The owner picks the preset (M0 ships one) or is interviewed (SA-Q20). The Strategist drafts in `.capdesk/scratch/`: strategy, policy, digest, profile, instrument entries.
4. `policy validate <draft>` passes before the owner sees the policy.
5. Owner gate 1. The owner confirms the policy, digest and profile, item by item. Only after that: `policy set`, then `artifact submit` for kinds `strategy`, `strategy-digest`, `profile`. The approval instruction is stored (confirmation decision note). Compliance before this gate or only at the end: SA-Q5.
6. Instrument entries are written; no M0 command for that exists (SA-Q27).
7. The Bookkeeper loads the first positions through the `update` path (FEAT-003). Owner gate 2: the owner confirms the positions.
8. The Compliance Checker submits a `compliance-verdict`; `run finish`; the Desk Lead's closing message.

Observable end state: `policy validate` exits 0; the digest and profile are stored with the owner's confirmation recorded; every instrument has exactly one sleeve or an unknown entry; position version 1 exists with `parent: null`; the manifest lists roles, pack ids, dispatch mode and the verdict; `doctor` exits 0.

Policy validation (ADR-0006): sleeve ids unique; targets in [0, 1] summing to 1 within 1e-9; vehicle weights sum to 1 within a sleeve; vehicle instruments exist; unknown keys refused.

| Case | Expected observable result |
|---|---|
| owner rejects or edits the policy draft | nothing written to the book; the Strategist revises in scratch |
| targets do not sum to 1.0 | exit `2`, error `field` names the sleeve targets |
| a typo key in the policy | exit `2`, names the key |
| instrument with no sleeve | accepted; queued in `unknowns.yaml`; `compute` reports a coverage gap |
| instrument whose `sleeve` is not a policy sleeve | exit `2` (ADR-0006: "must name a policy sleeve") |
| `setup` re-run on a configured book | SA-Q2 |
| a policy field with no strategy sentence behind it | Compliance `FAIL`. The schema carries no citation, so this check is judgement, not mechanical |
| thesis lines at setup | SA-Q3 |
