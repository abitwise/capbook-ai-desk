# ADR-0017: Valuation at the as-of — last known price, unvalued holdings, staleness thresholds, M0 policy defaults

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch3). Records owner decisions 11, 13 and 14 of 2026-11-27 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35). These answer System Analyst questions SA-Q7, SA-Q16 and SA-Q17 (context `gf-analysis`). Amends ADR-0006 (policy schema 1, missing prices) and ADR-0010 (the `stale` block's judgement column and the valuation-coverage lines). This is the compute and valuation ADR for M0. ADR-0006 keeps the price selection rule, and this ADR builds on it.

## Context

ADR-0006 selects, per held instrument, the latest close on or before the as-of, and FX on the same rule. It said "a missing price or rate is an unknown and a coverage gap" without saying how weights treat the gap. It also did not say which command writes that unknown, and `compute` and `render` are pure reads. ADR-0010 left the `stale` block without a judgement column until thresholds existed. The policy schema had `cash.excess_must_be_labelled` as a required field, but cash labels only arrive in M1, so every M0 status pack with excess cash would show an unlabelled-excess breach.

The owner decided on 2026-11-27:
- **11.** When a price or FX rate is missing at the as-of, the last known price is used, shown with its date and flagged stale. An instrument never priced is excluded from weights, and the coverage % is shown.
- **13.** `excess_must_be_labelled` defaults to false in M0 and is turned on in M1.
- **14.** `stale_price_days` (default 7) and `stale_positions_days` (default 45) join the M0 policy schema.

## Decision

**1. Price selection is unchanged (ADR-0006).** Per held instrument, the selected close is the latest close dated on or before the as-of. FX is selected on the same rule. That is the "last known price" of decision 11. A price dated after the as-of never counts (NFR-01). Every selected close and rate carries its date. Its **age** is the number of calendar days from that date to the as-of. Ages are computed from the two ISO dates by a civil-day count, never from the clock (ADR-0002). A stale price is still used for valuation. It is flagged, not dropped.

**2. Valued and unvalued rows.** Each position row (account and instrument) and each cash row is classified at the as-of:
- **Valued:** a selected close exists and, when its currency is not `base_currency`, a selected FX rate exists too. A cash row is valued when its currency is the base currency or a selected rate exists.
- **Unvalued**, with a reason. `PRICE_NEVER` means no close on or before the as-of, which includes an instrument whose only prices are dated later. `FX_NEVER` means a close exists but no rate to the base currency exists on or before the as-of. Cash in such a currency is unvalued with `FX_NEVER`.

**3. Weights cover the valued rows only.** Portfolio value `V` is the sum of the valued holdings and the valued cash, in the base currency. Every weight-based figure uses `V`: weights, drift, cap at market, cash buckets and concentration. An unvalued row is excluded from both the numerator and the denominator. It is never filled in, never valued at cost and never valued at zero (invariant 6).

**4. Valuation coverage.** Coverage is a count of rows: "valued N of M holdings (x.xx%)", where M counts position rows plus cash rows. It is not a share of value, because an unvalued row has no market value and its cost basis may itself need a missing rate, while a count is always defined.
- The `coverage` block gains a "Valuation coverage" section. It gives the count, and lists each unvalued row with its account, instrument (or cash currency), quantity, cost basis in its own currency, and reason. The cost basis shows the owner the size of the gap without a conversion.
- When coverage is below 100%, the body of each of `weights`, `drift`, `caps`, `cash-buckets` and `concentration` carries one fixed line, rendered by the core: `Excludes N unvalued holdings (see coverage).` The line sits inside the block, so `verify` covers it. A reader of a single block cannot mistake a partial total for the whole portfolio.
- The measure (a count of rows) is the Architect's choice. BA/PM may change it. Owner preference: `UNKNOWN - verify`.

**5. Missing prices are derived gaps, not stored unknowns (amends ADR-0006).** An unvalued row is recomputed from the book on every read. It is not written to `unknowns.yaml`, because `compute` and `render` are pure reads, allowed under `readonly`. The gap clears itself when `prices set` adds the price. ADR-0006's sentence becomes: "A missing price or rate is a coverage gap, reported by `compute` and by the `coverage` and `stale` blocks, never a guess." If BA/PM counts unvalued holdings in the M0 inbox (SA-Q15), they are a derived inbox source under the `prices=` ref (the ADR-0010 seam). They are not a stored entry.

**6. Staleness judgement (amends ADR-0010 `stale` block).** The `stale` block keeps its refs (`policy`, `positions`, `prices`) and gains a status column:

| Row | Date shown | Age | Status | Threshold |
|---|---|---|---|---|
| each held instrument | selected close date, or none | days at the as-of | `ok`, `stale` or `missing` (`missing` = `PRICE_NEVER`) | `monitoring.stale_price_days` |
| each FX rate the valuation needs | selected rate date, or none | days | `ok`, `stale` or `missing` (`missing` = `FX_NEVER`) | `monitoring.stale_price_days` (FX is a price; the design names no separate FX threshold) |
| each account | its positions `as_of` (ADR-0014 `accounts[]`) | days | `ok` or `stale` | `monitoring.stale_positions_days` |

- A row is `stale` when its age is **strictly greater** than the threshold. Age 0 is the as-of date itself. With the default of 7, a close 7 days old is `ok` and one 8 days old is `stale`. A threshold of 0 makes any earlier date stale.
- The thresholds come from the policy version named by the block's `policy=` ref, so `verify` recomputes the judgement from an immutable input.
- **Reading of decisions 11 and 14 together.** Decision 11's "flagged stale" is applied through decision 14's threshold. The date and age are always shown, and the `stale` flag appears past the threshold. Flagging every close not dated on the as-of exactly would flag every weekend and make the thresholds pointless. This is the Architect's reading of two decisions made in the same sitting: `UNKNOWN - verify` with the owner.

**7. M0 policy schema 1 additions (amends ADR-0006).**
- `cash.excess_must_be_labelled`: optional boolean, **default `false`**.
  - With `false`, the `cash-buckets` block shows excess cash as an amount, with no breach.
  - With `true` set explicitly in M0, every excess is reported as an unlabelled-excess breach, because labels cannot exist before M1. `policy validate` and `policy set` then return the warning `EXCESS_LABELS_UNAVAILABLE` (exit 0). The owner's explicit choice is honoured, not refused.
- `monitoring`: an optional block with `stale_price_days` (default **7**) and `stale_positions_days` (default **45**). Each is an integer of 0 or more. This is the design 9.1 `monitoring` block cut to the two fields M0 uses. Its other fields (`price_move_day_pct`, `drawdown_from_peak_pct`, `stale_dossier_days`, `stale_valuation_days`) arrive additively in M2 and M3. Unknown keys inside `monitoring` are refused in M0, the same as everywhere in the policy.
- **Defaults are materialised.** `policy set` writes the stored version with every defaulted field explicit. `policy validate` lists the defaults it applied in `data.defaults_applied[]`. So a stored policy version never relies on a default, and the `policy=` ref is a complete input. Changing a default later cannot change what an existing version means.
- The M0 preset writes `excess_must_be_labelled: false` and both thresholds explicitly.
- **M1 hand-off.** Turning labelling on for an existing book is a policy change through the decision journal (design 9.1), not a silent change of default. Whether M1 makes `true` the default for new policies is for the M1 cash-labels ADR to decide.

## Alternatives

- **Refuse `compute` while any holding is unvalued.** Rejected by the owner (SA-Q7). One missing price would block every status pack.
- **Value an unvalued holding at cost, or at zero.** Rejected. Cost is a guess about market value (invariant 6), and zero silently inflates every other weight.
- **Coverage as a share of value, using cost basis for the unvalued rows.** Rejected for M0. It mixes cost with market value, and the cost basis may need the very FX rate that is missing. It can be added beside the count later.
- **Write missing prices to `unknowns.yaml`.** Rejected. A read command would have to write, or entries would stay behind after the price arrived. Derived gaps are always current.
- **Flag every price not dated on the as-of.** Rejected (see the reading in decision 6).
- **Apply defaults at read time without storing them.** Rejected. The M1 default change would quietly alter what old policy versions mean, and verify of an old block would depend on the core's version.
- **Refuse `excess_must_be_labelled: true` in M0.** Rejected. That is stricter than the owner's decision, which sets a default, not a ban.

## Consequences

- CAP-022 currently says "`excess_must_be_labelled: true` shows a breach" and treats missing prices as gaps without the coverage line. BA/PM aligns it, and any stale-block ticket gains the status column. This ADR edits no ticket.
- The FEAT-004 and FEAT-006 behaviour rows for SA-Q7, SA-Q16 and SA-Q17 can point here (System Analyst).
- Golden files are needed for: a `PRICE_NEVER` row; an `FX_NEVER` row; a cash row in a currency with no rate; a stale close used for valuation; the boundary cases (age equal to the threshold is `ok`, threshold + 1 is `stale`); a policy with defaults materialised; and the `EXCESS_LABELS_UNAVAILABLE` warning.
- NFR-01: ages and judgement are pure functions of the as-of and stored inputs. NFR-10: a negative threshold or a non-integer is refused with exit 2, naming the field.
- Begin lines do not change, because no ref is added.

## Rollback

Before M7: change the rules, regenerate the golden files, and supersede this ADR. Stored policy versions keep their explicit fields, so the defaults can change without migrating them. After M7, a change of meaning for a stored field needs a schema bump (ADR-0006).
