---
id: FEAT-004
kind: feature
epic: EPIC-001
title: "Prices and portfolio compute"
requirements: [FR-04, NFR-01]
source: 2026-11-27-capbook-ai-desk-design.md sections 9.1, 10.1
created: 2026-11-27 by BA/PM
---
# FEAT-004 Prices and portfolio compute

Epic: EPIC-001

## Value
The owner sees where the portfolio stands against the strategy, with every figure computed and gaps shown, never guessed.

## Scope
- `prices set` (manual end-of-day prices and FX, with source and date).
- `compute`: weights, drift (absolute and relative bands), cash buckets, position caps at cost and at market, concentration by sector, country and non-base currency, coverage gaps.
- Definitions per design section 9.1; `--as-of` taken as an argument, never the clock.

## Out of scope
- Zones and margin of safety (FEAT-020).
- Automated price provider (FEAT-017).

## Acceptance outline
Feature-level outcomes. Tickets refine these in Workflow 03; this feature is not yet at the Definition of Ready.

- **Given** the example book and a fixed `--as-of` date, **when** `capdesk compute` runs twice, **then** the two outputs are byte-identical.
- **Given** the example book and its golden file, **when** `capdesk compute` runs, **then** every figure equals the golden file value.
- **Given** an instrument with no sleeve or a missing exposure, **when** `capdesk compute` runs, **then** it is reported as a coverage gap with a coverage percentage, and no value is filled in.

## Requirements
- Functional: FR-04
- Non-functional: NFR-01

## Dependencies
FEAT-002, FEAT-003.

## Open items
- Rounding rules: Architect/Design.


## Behavior
_Added 2026-11-27 by System Analyst (context `gf-analysis`). The design wins on conflict; structure follows ADR-0002, ADR-0003 and ADR-0006. `SA-Qn` labels refer to the open-questions note in context `gf-analysis`._

`prices set`: one end-of-day close per instrument per date with currency and `source: manual`; FX the same way. Adding is allowed. A different value for an existing instrument and date is refused (`PRICE_CONFLICT`, ADR-0006). Refused with exit `2`, book unchanged: unknown instrument, non-positive price, missing currency or date. A currency differing from the instrument master: proposed refusal, `UNKNOWN - verify`.

`compute`. Inputs: the policy, the head position version, the instrument master, and the price selection (per instrument, the latest close and FX dated on or before `--as-of`). The core never reads the clock. `--as-of` defaults to today in the CLI and is echoed in the output and recorded in the manifest (ADR-0002, ADR-0007).
Outputs: weights per position and per sleeve; drift per sleeve in absolute points and relative percent (breach when either band triggers); cash buckets (permanent = floor × portfolio value; the rest is excess); position cap at market; concentration by sector, country and non-base currency, each with coverage %; a list of coverage gaps. The cap at cost applies to buys only (design 9.1), so it is not an M0 output. Display rounding: 2 dp (ADR-0002).

| Case | Expected observable result |
|---|---|
| run twice, same book and as-of | byte-identical, also under a different TZ and locale |
| held instrument has no price or FX on or before as-of | recorded as an unknown and a coverage gap, never guessed. Whether weights cover the priced subset or compute refuses: SA-Q7 |
| price dated after as-of | ignored |
| old price, stale-data section | M0 policy schema has no `monitoring` thresholds (ADR-0006): SA-Q17 |
| instrument with no sleeve | coverage gap; whether it counts in the portfolio total: `UNKNOWN - verify` |
| sleeve with target 0 (relative drift undefined) | `UNKNOWN - verify` (Architect) |
| sleeve with no holdings | weight 0, drift = −target |
| missing sector/country/currency exposure | coverage gap with percentage |
| excess cash with no label (labels are M1) | SA-Q16 |
| no position version yet | refused; exit code `UNKNOWN - verify` |
| owner mistyped a manual price | M0 refuses a re-set (`PRICE_CONFLICT`), so the only route is an out-of-band edit plus `ledger adopt`. Artifacts rendered with the old price then fail `BLOCK_INPUT_MISSING` on a later verify. SA-Q29 |
