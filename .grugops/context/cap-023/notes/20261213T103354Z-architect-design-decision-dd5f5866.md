---
id: 20261213T103354Z-architect-design-decision-dd5f5866
kind: decision
by: architect-design
at: 2026-12-13T10:33:54.888Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - A-023-2
  - ADR-0017
  - ADR-0002
  - EPIC-001
  - FEAT-004
  - FR-04
  - NFR-01
  - NFR-15
  - 20261213T101426Z-ba-pm-decision-f5dfc9ed
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:ccbfe167b0b05daa6e8881600000d18d42bbd480d128d39af41664fea4914c5c
---

# Architect: A-023-2 ruled in ADR-0017 decision 15 (amendment cap-023-arch); CAP-023 back to BA/PM

Task cap-023-arch, on Orchestrator routing 6443e2c0, answering BA/PM decision f5dfc9ed (questions a to d). Read at local main e2e64537. No code changed, no test run. Not an owner item; a two-way decision (derived on every read, stored nowhere).

## (a) Breach types and the subject field
- New types `sector_max`, `country_max`, `non_base_currency_max`, sorted after `cash_excess` in that order. CAP-022 entries keep their relative order.
- Every entry gains TWO fields, `sector` and `country`: `{type, sleeve, account, instrument, sector, country}`. `sector_max` names its sector in `sector`, `country_max` its country in `country`; `non_base_currency_max` names nothing (one per book). Fields that do not apply are `null`, on CAP-022 types too.
- Within a type, sort by the one subject field with `byCodeUnit`. Text: `breach: sector_max, sector: "<name>"` (quoted form, owner text); CAP-022 breach lines keep their bytes.
- Replaces BA/PM's default of one generic `name` field. Tradeoff: two nulls on every entry instead of one; gain: the field says what the subject is, and nothing reads like the master's own `name` (instrument display name).

## (b) Limits
- In `limits`: `sector_max_pct`, `country_max_pct`, `non_base_currency_max_pct` (accepts BA/PM's default). Same 1e9 rule, never `null` under policy schema 1. As is under WEIGHTS_UNAVAILABLE. CAP-022's text `limits:` line keeps its bytes; one new text line after it, text named by the Tech Lead.

## (c) Shape: two keys, not one mixed key
- `concentration`: `{sector, country, currency, non_base_pct}`, `null` AS A WHOLE under WEIGHTS_UNAVAILABLE. `sector`/`country` = `{names, cash, coverage_pct}`; `currency` = `{names, coverage_pct}`. `names` entries `{name, value, share_pct}` sorted by `name`; `cash` = `{value, share_pct}` (C and C/V, present also at "0.00").
- `exposure_gaps`: `{sector, country, currency}`, each a sorted list of instrument ids, as is under WEIGHTS_UNAVAILABLE. No `gap_count` field: the count is the list length (as `no_sleeve`); text mode prints the count.
- Replaces BA/PM's default (one mixed key with per-field nulls). Tradeoff: a reader joins coverage and gaps across two keys; gain: decision 12 keeps one null rule, mirroring `weights` and `no_sleeve`.
- Name value = sum over instruments whose map holds the name of (instrument value x map share), plus valued cash rows in that currency for currency. share_pct = name value / V (one division). Summation order is the Tech Lead plan's. Non-base share stays the sum of unrounded per-currency shares (decision 10).
- Names listed: in a map of a held instrument with at least one valued row, or a valued cash row's currency. A 0 share is listed. No normalisation: `Technology` and `technology` are two names.

## (d) Confirmed
Coverage below 0% in an overdraft book with V above 0 is shown as computed: V 1000.00, unmapped 5000.00, cash -4000.00 gives sector `coverage_pct` "-400.00" with 1 gap. Coverage is never above 100% (close, rate, quantity all above 0).

## For BA/PM
Fold into CAP-023: criteria 3, 5, 13 name their entry (e.g. `{type: "sector_max", sleeve: null, account: null, instrument: null, sector: "technology", country: null}`); criteria 14 and 15 read `concentration: null` and the lists in `exposure_gaps`; Dependencies lists the existing-test edits in ADR-0017 Consequences (cap-023-arch). No board move by the Architect: CAP-023 is in Backlog and returns to BA/PM for the DoR re-check.

## NFRs
NFR-01 and NFR-15, owner of record Tech Lead. No new NFR.
