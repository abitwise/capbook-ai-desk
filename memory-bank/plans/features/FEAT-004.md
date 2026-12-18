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
_Added 2026-11-27 by System Analyst (context `gf-analysis`). Refreshed 2026-11-27 (context `gf-analysis2`) against ADR-0002, ADR-0006, ADR-0010, ADR-0011, ADR-0012, ADR-0015, ADR-0017 and the owner decisions (context `owner-decisions`). The design wins on conflict. `SA-Qn` labels refer to the question notes in contexts `gf-analysis` and `gf-analysis2`. "BA/PM rule" means the gf-tickets decision note on the System Analyst questions. Lines updated 2026-11-27 (context `gf-analysis4`): the codes from ADR-0026, and the BA/PM answer to SA-Q30 and the kept coverage default (context `gf-plan3`). Lines updated 2026-11-27 (context `gf-analysis5`) against ADR-0017 as amended in gf-arch8: decision 8 (cash rows and the `cash` sleeve), decision 2 (a close is valued in its own currency, SA-Q39 resolved), decision 6 (the stale reading, now confirmed by the owner)._ Lines updated 2026-11-27 (context `gf-analysis6`): `FLAG_MISSING` on `prices set` (ADR-0007 gf-arch10; SA-Q46 resolved); BA/PM kept the `POLICY_HEAD_NONE` refusal and the cash-sleeve rule (context `gf-plan4`); the order of the two head codes (ADR-0026 gf-arch12); `compute` refused on an invalid config (ADR-0026 gf-arch10; SA-Q44 resolved); SA-Q45 still with the owner, now isolated to one CAP-022 expectation (context `gf-plan5`)._ _Lines updated 2026-12-06 (context `cap-022`, System Analyst) against ADR-0002 rule 5 (gf-arch9 breach comparisons, gf-arch85 domain of `compute`), ADR-0006 and ADR-0017 (gf-arch81 the rate used, gf-arch85 decisions 2 and 9), ADR-0011 gf-arch81 E5, and the owner's SA-Q45 answer A (note 4cacb766). Open questions SA-Q69 to SA-Q80 are in the cap-022 notes, not in this table._ _Lines updated 2026-12-06 (context `cap-022`, BA/PM) for ADR-0017 decisions 11 to 14 (cap-022-arch) and the BA/PM answers to SA-Q69, SA-Q74, SA-Q78 and SA-Q79; marked "(cap-022 BA/PM)"._

Actors: owner (supplies every price in M0); the Bookkeeper, which transcribes owner-supplied prices in the prices step of `setup` (after the last positions apply, before `run finish`) and optionally of `update` (after the apply), one `prices set` per close or FX rate, never looking up, estimating or deriving a price, then quotes the coverage and names every holding still unvalued (SA-Q30, BA/PM rule in context `gf-plan3`); core CLI.

`prices set <instrument|pair> <value> --date <d> --currency <c>`: one end-of-day close per instrument per date with currency and `source: manual`; FX the same way. Not gated (ADR-0012); allowed with no run open (ADR-0013). Adding is allowed. A different value for an existing instrument and date is refused `PRICE_CONFLICT`. `--date` and `--currency` are required: absent from argv, exit `2` `FLAG_MISSING` with `field: date` / `field: currency`, one error per missing flag, before the book is opened; present with an empty value, `FLAG_VALUE_INVALID` (ADR-0007 gf-arch10, CAP-021). Refused with exit `2`, book unchanged: unknown instrument, non-positive value, a `--currency` differing from the instrument's master currency (`CURRENCY_MISMATCH`, `field: currency`, with or without `--correct`; BA/PM rule, ADR-0026).

Correction (`--correct --reason <text>`, ADR-0015; ticket CAP-045 in EPIC-001): replaces the existing manual entry and appends `{previous, reason}` to its `corrections`, oldest first. `NOTHING_TO_CORRECT` when no entry exists; warning `NO_CHANGE` when the value is equal; `--reason` required and non-empty. This is the only correction route: a hand edit of an existing price entry gives `PRICE_CONFLICT` on adopt (ADR-0011).

`compute` (a pure read, allowed under `readonly`). Inputs: the policy head, the head position version (with either head missing: `POLICY_HEAD_NONE` / `POSITIONS_HEAD_NONE`, ADR-0026), the instrument master, and the price selection: per held instrument the latest close dated on or before `--as-of`, FX on the same rule (ADR-0006). The core never reads the clock; `--as-of` defaults to today in the CLI, is echoed, and is recorded in a run's manifest.

Valuation at the as-of (owner decisions 11, 13, 14; ADR-0017):
- A stale price is still used, shown with its date and its age in days (a civil-day count from the two ISO dates).
- A row is **valued** when a close exists and, outside the base currency, a rate exists too. Cash is valued in the base currency or with a rate. The currency is the close's own `currency` field (a cash row's own currency), never the master's; the two agree because `prices set` refuses `CURRENCY_MISMATCH` (ADR-0017 decision 2). So the classification reads the policy, the position version and the price selection only.
- A row is **unvalued** with `PRICE_NEVER` (no close on or before the as-of, including an instrument priced only later) or `FX_NEVER` (a close but no rate). Cash in a currency with no rate is `FX_NEVER`. (cap-022) Or `FIGURE_OUT_OF_RANGE`: its base-currency value is not finite, is 1e13 or more in magnitude, or is 0 while none of its stored figures is 0. The first reason that applies wins, in that order. The reason is a `data` value, not a registered code (ADR-0017 decision 2, gf-arch85).
- (cap-022) "A rate to the base currency" is the entry whose `base` is the row's currency and whose `quote` is `base_currency`; an inverse pair is never used, and no rate is inverted or crossed (ADR-0006 gf-arch81).
- Portfolio value V = valued holdings + valued cash. Weights, drift, cap at market, cash buckets and concentration use V; an unvalued row is excluded from numerator and denominator, never valued at cost or at zero.
- Valuation coverage = "valued N of M holdings (x.xx%)", a count of rows (position rows plus cash rows). The Architect's default, kept by BA/PM (context `gf-plan3`).
- Unvalued rows are derived gaps, recomputed on every read and never written to `unknowns.yaml`; a gap clears when `prices set` adds the price.

Outputs: weights per position and per sleeve, with valued cash rows in the sleeve `cash` when the policy has one and otherwise on one fixed line "Cash (no sleeve)" (ADR-0017 decision 8, the Architect's rule, kept by BA/PM in context `gf-plan4`; CAP-022 criteria 8 and 9); drift per sleeve in absolute points and relative percent (breach when either band triggers); cash buckets (permanent = floor × V; the rest is excess, shown as an amount with no breach while `excess_must_be_labelled` is `false`, the M0 default; (cap-022 BA/PM) below the floor, per ADR-0017 decision 11: permanent = the cash held, excess 0, and a shortfall amount, with no floor breach in M0); position cap at market ((cap-022 BA/PM, SA-Q69) a position is one instrument, its valued rows summed over every account; a cash row is never a position); concentration by sector, country and non-base currency, each with its coverage %; valuation coverage; the list of gaps. The cap at cost applies to buys only (design 9.1), so it is not an M0 output. Reported figures are binary64 rounded once at output (ADR-0002); stored amounts are exact decimals (ADR-0018).

| Case | Expected observable result |
|---|---|
| run twice, same book and as-of | byte-identical, also under a different TZ, locale and clock |
| held instrument's last close is older than the as-of | that close is used; its date and age are shown; it is flagged `stale` only when the age is strictly greater than `monitoring.stale_price_days` (the `stale` block, FEAT-006): with 7, a close 7 days old is `ok`, 8 days old `stale`. Confirmed by the owner (ADR-0017 decision 6) |
| held instrument never priced on or before the as-of | `PRICE_NEVER`: excluded from weights; listed under valuation coverage with quantity, cost basis in its own currency and reason; coverage below 100% |
| close exists but no FX rate to base | `FX_NEVER`: excluded the same way |
| cash in a currency with no rate | `FX_NEVER`: excluded from V, from the cash buckets and, when the policy has a `cash` sleeve, from that sleeve's weight |
| account snapshot (`accounts[].as_of`) older than the as-of | date and age shown in `stale`; flagged `stale` only when the age is strictly greater than `monitoring.stale_positions_days`: with 45, 45 days `ok`, 46 days `stale` (ADR-0017 decision 6) |
| policy has a sleeve with id `cash`; the position version holds cash rows | every valued cash row counts in the `cash` sleeve's weight, next to any instrument whose `sleeve` is `cash`; the sleeve's drift is judged on both bands like any other (ADR-0017 decision 8) |
| policy has a `cash` sleeve; no cash rows and no `cash` instrument | weight 0, drift = −target (the "sleeve with no holdings" row) |
| policy has no `cash` sleeve; the position version holds cash rows | valued cash counts in V and in no sleeve; `compute` and the `weights` block show one fixed line "Cash (no sleeve)" with its weight; sleeve weights sum to 1 minus that line; not a gap, not a breach (ADR-0017 decision 8) |
| a money-market fund whose `sleeve` is `cash` | counts in the `cash` sleeve's weight, not in the cash buckets; permanent and excess cash come from cash rows only (ADR-0017 decision 8) |
| valuation coverage below 100% | each weight-based block carries "Excludes N unvalued holdings (see coverage)." (ADR-0017 decision 4, CAP-030). (cap-022 BA/PM, SA-Q79) `compute`'s own output does not carry the line; it shows the coverage count and the unvalued rows |
| price dated after the as-of | ignored |
| instrument with no sleeve | counts in V; reported as a gap (BA/PM rule) |
| sleeve with target 0 | only the absolute band applies; relative drift is not judged (BA/PM rule) |
| sleeve with no holdings | weight 0, drift = −target |
| missing sector/country/currency exposure | coverage gap with percentage, never filled in; also queued as an unknown by the `instruments set` that recorded the instrument (BA/PM rule) |
| excess cash with `excess_must_be_labelled: false` (M0 default) | excess shown as an amount, no unlabelled-excess breach (owner decision 13). With a policy `cash` sleeve the same cash still counts in that sleeve's drift, so it can breach there (ADR-0017 decision 8); with the preset (ADR-0027, accepted) that happens above 6.25% or below 3.75% cash. ~~Whether the `cash` sleeve is flagged on drift is still SA-Q45 (owner); the default as written is flagged.~~ (cap-022) SA-Q45 answered A by the owner (note 4cacb766, item 3): the `cash` sleeve is flagged on drift under its normal bands (CAP-022 criteria 8 and 12) |
| excess cash with `excess_must_be_labelled: true` set explicitly | every excess shown as an unlabelled-excess breach; `policy set` warned `EXCESS_LABELS_UNAVAILABLE`. (cap-022 BA/PM; ADR-0017 decision 11) One `cash_excess` breach for the book, only when the excess displays above "0.00" (an unrounded 3.55e-15 is no breach; "0.01" is one); `compute` also returns `EXCESS_LABELS_UNAVAILABLE` (file: the stored policy version, field `cash.excess_must_be_labelled`), also at "0.00" and under `WEIGHTS_UNAVAILABLE`; the message for all three commands becomes `cash excess labels arrive in M1; until then any excess cash is reported as a breach` (owner sign-off on the test edit pending) (CAP-022 criteria 6, 26) |
| no position version yet | exit `2` `POSITIONS_HEAD_NONE`, hint: load positions with `positions import` (BA/PM rule; ADR-0026). The same code refuses `render` of a block whose inputs include `positions` (FEAT-006) |
| no policy head yet (instruments set, policy not yet set, during setup) | exit `2` `POLICY_HEAD_NONE`, hint: `policy set` (ADR-0026). BA/PM kept the refusal (context `gf-plan4`, decision 1; CAP-022 criterion 7). Nothing in the setup flow computes in that window (ADR-0009) |
| neither head yet (a book fresh from `init`) | exit `2` with both codes listed, `POLICY_HEAD_NONE` first, then `POSITIONS_HEAD_NONE` (ADR-0026 gf-arch12) |
| a price `--currency` other than the instrument's master currency, on `prices set` or `prices set --correct` | exit `2` `CURRENCY_MISMATCH`, `field: currency`, book unchanged (ADR-0026) |
| setup or update finishes its prices step with a holding still unpriced | the Bookkeeper names each unvalued holding from `compute`; the run may still finish; the M0 exit run (CAP-043) requires 100% valuation coverage on the example inputs (BA/PM rule SA-Q30, context `gf-plan3`) |
| owner mistyped a manual price | `prices set … --correct --reason`; later verify of artifacts rendered with the old value gives a `BLOCK_OUTDATED` warning naming `prices`, never a failure (ADR-0010, ADR-0015) |
| `prices set` while a run is open, after its blocks were rendered | the derived `prices=` ref moves; that run's `artifact submit` is refused `BLOCK_STALE` and the agent re-renders (ADR-0010) |
| a blocking out-of-band edit pending | `compute` still answers, with warning `OUT_OF_BAND_PENDING` (ADR-0011) |
| the pending edit makes `.capdesk/config.yaml` invalid (or the config is invalid with nothing pending) | `compute` is refused, exit `2` `CONFIG_INVALID` or the field code, no figures; the scan's `OUT_OF_BAND_PENDING` stays in `warnings[]` (ADR-0026 gf-arch10; SA-Q44 resolved) |
| `prices set` without `--date` or `--currency` | exit `2` `FLAG_MISSING` with that `field`, one error per missing flag, before `NOT_A_BOOK`; nothing written (ADR-0007 gf-arch10, CAP-021) |
| (cap-022) a drift, or a position weight at market, equal to its limit after both sides are rounded to 4 dp | no breach; a breach is strictly greater after `toBasisPoints` on both sides (relative drift divided first from unrounded parts); limits read at 4 dp, so a 0.123456 cap is 1235 bp (ADR-0002 rule 5 gf-arch9; CAP-022 criteria 10, 11) |
| (cap-022) only the inverse pair is stored (`EUR/USD` for a USD row, base EUR) | `FX_NEVER`; with `USD/EUR` added the row is valued, and the inverse entry changes nothing (ADR-0006 gf-arch81; CAP-022 criterion 14) |
| (cap-022) a close for an instrument not held, or any close dated after the as-of, is added | the selection id (`prices=`) is unchanged; a newer close on or before the as-of for a held instrument changes it (CAP-022 criterion 15) |
| (cap-022) a prices file holding a selected close is replaced by hand: not YAML, or over the parse-work budget | exit `2`, exactly 1 `FILE_MODIFIED`, `file: prices/<d>.yaml`, no `line` or `field`, the E5 message; `OUT_OF_BAND_PENDING` for that file; no figures; book unchanged (ADR-0011 gf-arch81 E5; CAP-022 criterion 17) |
| (cap-022) a close of 1e22, or of 131071 nines | that row `FIGURE_OUT_OF_RANGE`, listed with its stored strings, excluded from V; exit `0`, no `INTERNAL_ERROR`. With no rate to base, the reason is `FX_NEVER` instead (CAP-022 criterion 19) |
| (cap-022) a row worth 9999999999999.99, and one worth 1e13 | the first is valued; the second `FIGURE_OUT_OF_RANGE`. A product of non-zero figures that underflows to 0 is `FIGURE_OUT_OF_RANGE`, never valued at 0.00 (CAP-022 criterion 20) |
| (cap-022) V not above 0 (every row `PRICE_NEVER`, or cash that nets V to 0 or below) | exit `0`; exactly 1 warning `WEIGHTS_UNAVAILABLE`, message `portfolio value is not above 0, so no weight-based figure is computed`; no weight, drift, cap-at-market or cash-bucket figure and no breach; V, coverage, unvalued rows and the price selection with dates and ages still shown (ADR-0017 decision 9; CAP-022 criterion 21) |
| (cap-022) V above 0 but a weight-based value side at 1e9 or more in magnitude (for example a sleeve target of 1e-12) | as above, with message `a share is out of the range compute can show, so no weight-based figure is computed` (CAP-022 criterion 22) |
| (cap-022) `drift_band.abs_pp` or `rel_pct` of 1e11 or more | that band raises no breach and never reaches `toBasisPoints` or `formatWeight`; where shown it is one fixed text, never exponent form (CAP-022 criterion 22) |
| (cap-022) a position version with no rows (M = 0) | coverage "valued 0 of 0 holdings" with no share; V "0.00"; `WEIGHTS_UNAVAILABLE` with the first message (CAP-022 criterion 23) |
| (cap-022) any stored figure shown (quantity, cost basis, cash amount, close, rate) | shown byte for byte as its stored string, never reformatted; `num.ts` formats computed figures only (ADR-0002 rule 5 gf-arch85; CAP-022 criterion 24) |
| (cap-022 BA/PM) valued cash C below `cash.floor` × V, or negative (an overdraft) | permanent = C, excess 0.00, shortfall = floor × V − C; no breach, no warning (no floor breach in M0). At V 1000 and floor 0.05: C 40 gives 40.00 / 0.00 / 10.00; C −20 gives −20.00 / 0.00 / 70.00 (ADR-0017 decision 11; CAP-022 criterion 25) |
| (cap-022 BA/PM) one instrument held in two accounts | one position: its valued rows summed; with 0.40 and 0.30 of V against a 0.65 cap, exactly 1 `cap_at_market` breach naming the instrument. Cash rows are never tested against the cap (SA-Q69, owner confirmation asked; CAP-022 criterion 31) |
| (cap-022 BA/PM) `--as-of` earlier than an account's `as_of` | no refusal, no new warning: the head's rows are valued at the prices selected on or before the as-of (SA-Q74; CAP-022 criterion 32) |
| (cap-022 BA/PM) `--json` output on exit 0 | one key set (ADR-0017 decision 12); under `WEIGHTS_UNAVAILABLE`, `weights` and `cash_buckets` are `null` and `breaches` is `[]`; warnings in the order `OUT_OF_BAND_PENDING`, `EXCESS_LABELS_UNAVAILABLE`, `WEIGHTS_UNAVAILABLE` (CAP-022 criteria 26, 27) |
| (cap-022 BA/PM) a sleeve with target 0 holding 5% of V | `drift_rel_pct` `null`; only the absolute band is judged; no `WEIGHTS_UNAVAILABLE` (CAP-022 criterion 28) |
| (cap-022 BA/PM) policy with no `cash` sleeve and no cash held | the "Cash (no sleeve)" line is still shown, at 0.00, in text and as `weights.cash_no_sleeve`; a sleeve whose id is "Cash (no sleeve)" is a separate sleeve entry (CAP-022 criterion 28) |
| (cap-022 BA/PM) a rate for a currency nothing holds is added | the selection id (`prices=`) is unchanged; a newer needed rate changes it (ADR-0017 decision 13; CAP-022 criterion 29) |
| (cap-022 BA/PM) a damaged prices file dated on or before the as-of whose closes are all superseded | exit `2`, exactly 1 `FILE_MODIFIED` naming it: `compute` fails closed (ADR-0017 decision 14; CAP-022 criterion 17) |
| (cap-022 BA/PM) a damaged prices file dated after the as-of; `prices/notes.txt` or `prices/2026-02-30.yaml` | not read; exit `0` with `OUT_OF_BAND_PENDING`; figures unchanged (CAP-022 criterion 30) |
| (cap-022 BA/PM) no `prices/` folder; a `prices/` that cannot be listed | no prices, every held instrument `PRICE_NEVER`; unlistable: exit `2`, 1 `FILE_MODIFIED`, `file: prices`, `the directory cannot be listed (<ERRNO>)` (CAP-022 criterion 30) |
