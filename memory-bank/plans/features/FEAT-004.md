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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0002, ADR-0006, ADR-0010, ADR-0011, ADR-0012, ADR-0015, ADR-0017 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis4`): the codes from ADR-0026, and the BA/PM answer to SA-Q30 and the kept coverage default (context `gf-plan3`)._

Actors: owner (supplies every price in M0); the Bookkeeper, which transcribes owner-supplied prices in the prices step of `setup` (after the last positions apply, before `run finish`) and optionally of `update` (after the apply), one `prices set` per close or FX rate, never looking up, estimating or deriving a price, then quotes the coverage and names every holding still unvalued (SA-Q30, BA/PM rule in context `gf-plan3`); core CLI.

`prices set <instrument|pair> <value> --date <d> --currency <c>`: one end-of-day close per instrument per date with currency and `source: manual`; FX the same way. Not gated (ADR-0012); allowed with no run open (ADR-0013). Adding is allowed. A different value for an existing instrument and date is refused `PRICE_CONFLICT`. Refused with exit `2`, book unchanged: unknown instrument, non-positive value, missing currency or date, a `--currency` differing from the instrument's master currency (`CURRENCY_MISMATCH`, `field: currency`, with or without `--correct`; BA/PM rule, ADR-0026).

Correction (`--correct --reason <text>`, ADR-0015; ticket CAP-045 in EPIC-001): replaces the existing manual entry and appends `{previous, reason}` to its `corrections`, oldest first. `NOTHING_TO_CORRECT` when no entry exists; warning `NO_CHANGE` when the value is equal; `--reason` required and non-empty. This is the only correction route: a hand edit of an existing price entry gives `PRICE_CONFLICT` on adopt (ADR-0011).

`compute` (a pure read, allowed under `readonly`). Inputs: the policy head, the head position version (with either head missing: `POLICY_HEAD_NONE` / `POSITIONS_HEAD_NONE`, ADR-0026), the instrument master, and the price selection: per held instrument the latest close dated on or before `--as-of`, FX on the same rule (ADR-0006). The core never reads the clock; `--as-of` defaults to today in the CLI, is echoed, and is recorded in a run's manifest.

Valuation at the as-of (owner decisions 11, 13, 14; ADR-0017):
- A stale price is still used, shown with its date and its age in days (a civil-day count from the two ISO dates).
- A row is **valued** when a close exists and, outside the base currency, a rate exists too. Cash is valued in the base currency or with a rate.
- A row is **unvalued** with `PRICE_NEVER` (no close on or before the as-of, including an instrument priced only later) or `FX_NEVER` (a close but no rate). Cash in a currency with no rate is `FX_NEVER`.
- Portfolio value V = valued holdings + valued cash. Weights, drift, cap at market, cash buckets and concentration use V; an unvalued row is excluded from numerator and denominator, never valued at cost or at zero.
- Valuation coverage = "valued N of M holdings (x.xx%)", a count of rows (position rows plus cash rows). The Architect's default, kept by BA/PM (context `gf-plan3`).
- Unvalued rows are derived gaps, recomputed on every read and never written to `unknowns.yaml`; a gap clears when `prices set` adds the price.

Outputs: weights per position and per sleeve; drift per sleeve in absolute points and relative percent (breach when either band triggers); cash buckets (permanent = floor × V; the rest is excess, shown as an amount with no breach while `excess_must_be_labelled` is `false`, the M0 default); position cap at market; concentration by sector, country and non-base currency, each with its coverage %; valuation coverage; the list of gaps. The cap at cost applies to buys only (design 9.1), so it is not an M0 output. Reported figures are binary64 rounded once at output (ADR-0002); stored amounts are exact decimals (ADR-0018).

| Case | Expected observable result |
|---|---|
| run twice, same book and as-of | byte-identical, also under a different TZ, locale and clock |
| held instrument's last close is older than the as-of | that close is used; its date and age are shown; it is flagged `stale` when the age is strictly greater than `monitoring.stale_price_days` (the `stale` block, FEAT-006). Reading "flagged stale = past the threshold" awaits owner confirmation (ADR-0017) |
| held instrument never priced on or before the as-of | `PRICE_NEVER`: excluded from weights; listed under valuation coverage with quantity, cost basis in its own currency and reason; coverage below 100% |
| close exists but no FX rate to base | `FX_NEVER`: excluded the same way |
| cash in a currency with no rate | `FX_NEVER`: excluded from V and from the cash buckets |
| valuation coverage below 100% | each weight-based output carries "Excludes N unvalued holdings (see coverage)." |
| price dated after the as-of | ignored |
| instrument with no sleeve | counts in V; reported as a gap (BA/PM rule) |
| sleeve with target 0 | only the absolute band applies; relative drift is not judged (BA/PM rule) |
| sleeve with no holdings | weight 0, drift = −target |
| missing sector/country/currency exposure | coverage gap with percentage, never filled in; also queued as an unknown by the `instruments set` that recorded the instrument (BA/PM rule) |
| excess cash with `excess_must_be_labelled: false` (M0 default) | excess shown as an amount, no breach (owner decision 13) |
| excess cash with `excess_must_be_labelled: true` set explicitly | every excess shown as an unlabelled-excess breach; `policy set` warned `EXCESS_LABELS_UNAVAILABLE` |
| no position version yet | exit `2` `POSITIONS_HEAD_NONE`, hint: load positions with `positions import` (BA/PM rule; ADR-0026). The same code refuses `render` of a block whose inputs include `positions` (FEAT-006) |
| no policy head yet (instruments set, policy not yet set, during setup) | exit `2` `POLICY_HEAD_NONE`, hint: `policy set` (ADR-0026). Refusing is an Architect default; BA/PM may decide `compute` answers without a policy, and then the code goes unused. Nothing in the setup flow computes in that window (ADR-0009) |
| neither head yet (a book fresh from `init`) | exit `2` with both `POSITIONS_HEAD_NONE` and `POLICY_HEAD_NONE` listed (ADR-0026) |
| a price `--currency` other than the instrument's master currency, on `prices set` or `prices set --correct` | exit `2` `CURRENCY_MISMATCH`, `field: currency`, book unchanged (ADR-0026) |
| setup or update finishes its prices step with a holding still unpriced | the Bookkeeper names each unvalued holding from `compute`; the run may still finish; the M0 exit run (CAP-043) requires 100% valuation coverage on the example inputs (BA/PM rule SA-Q30, context `gf-plan3`) |
| owner mistyped a manual price | `prices set … --correct --reason`; later verify of artifacts rendered with the old value gives a `BLOCK_STALE` warning naming `prices`, never a failure (ADR-0010, ADR-0015) |
| `prices set` while a run is open, after its blocks were rendered | the derived `prices=` ref moves; that run's `artifact submit` is refused `BLOCK_STALE` and the agent re-renders (ADR-0010) |
| a blocking out-of-band edit pending | `compute` still answers, with warning `OUT_OF_BAND_PENDING` (ADR-0011) |
