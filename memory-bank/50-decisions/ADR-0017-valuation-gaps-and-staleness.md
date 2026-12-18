# ADR-0017: Valuation at the as-of — last known price, unvalued holdings, staleness thresholds, M0 policy defaults

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch3). Records owner decisions 11, 13 and 14 of 2026-11-27 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35). These answer System Analyst questions SA-Q7, SA-Q16 and SA-Q17 (context `gf-analysis`). Amends ADR-0006 (policy schema 1, missing prices) and ADR-0010 (the `stale` block's judgement column and the valuation-coverage lines). This is the compute and valuation ADR for M0. ADR-0006 keeps the price selection rule, and this ADR builds on it.

Amended 2026-11-27 (Architect/Design, subtask gf-arch8). The edited text is marked "(gf-arch8)".
- Decision 6: the owner confirmed the reading of "flagged stale" (second decision set, item 5A, note 20261127T224416Z-orchestrator-decision-1ca3a5ae). A price's date and age are always shown; it is flagged `stale` only when its age is strictly greater than `stale_price_days` (default 7). The account rule reads the same way with `stale_positions_days` (default 45, decision 14). The `UNKNOWN - verify` on the reading is removed.
- Decision 2: the currency a close is valued in is the close's own `currency` field. This settles which inputs the valued/unvalued classification reads (System Analyst SA-Q39, ADR-0010 amendment).
- New decision 8: cash rows count in the sleeve `cash` when the policy has one. Needed by the M0 preset (ADR-0027, proposed) and by the design 9.1 example policy.

Amended 2026-11-27 (Architect/Design, subtask gf-arch9). The edited text is marked "(gf-arch9)". The owner chose rounding option A (third decision set, item 1A, note 20261127T230124Z-orchestrator-decision-c9fc4373). Every breach that compute judges (drift bands, cap at market, concentration) compares the figures as displayed: both the value and the policy limit are rounded to 4 dp, and a value equal to its limit is not a breach. The normative rule, the helper `toBasisPoints` and the worked examples are in ADR-0002 rule 5, "Breach comparisons". This ADR adds only the coverage clarification in decision 4.

Pointer (Architect/Design, subtask gf-arch81, 2026-12-01). ADR-0006 (gf-arch81) fixes what a stored rate means: one unit of `base` is worth `rate` units of `quote`. "A rate to the base currency" below is the entry whose `base` is the row's currency and whose `quote` is the policy's `base_currency`. The inverse pair is not used, and no rate is derived from other rates. A row with only the inverse rate is `FX_NEVER`. CAP-022 builds the selection. The text below is not edited.

Amended 2026-12-01 (Architect/Design, subtask gf-arch85). This answers design items A-022-1 and A-023-1 from the BA/PM Definition-of-Ready pass (context `gf-plan91`, note 20261201T193805Z-ba-pm-decision-68ab523a). The edited text is marked "(gf-arch85)". It refuses no input that a writer accepts today, and no writer or reader changes.
- A-022-1: decision 2 gains the unvalued reason `FIGURE_OUT_OF_RANGE`, and new decision 9 covers the case where no weight-based figure can be computed (warning `WEIGHTS_UNAVAILABLE`). The number domain these rest on is in ADR-0002 rule 5, "The domain of `compute`" (gf-arch85).
- A-023-1: new decision 10 sets the concentration coverage measure and says how cash rows count in sector, country and currency.

Amended 2026-12-06 (Architect/Design, subtask cap-022-arch). This answers System Analyst questions SA-Q70 to SA-Q73 for CAP-022 (context `cap-022`, note 20261206T075314Z-system-analyst-observation-9c06eeba). The new text is decisions 11 to 14 and the entries marked "(cap-022-arch)". It refuses no input that a writer accepts today, and no writer, reader or stored file changes.
- SA-Q70 and SA-Q71: new decision 11 sets the cash buckets when cash is below the floor, and the unlabelled-excess breach and its warning. The rounding line is in ADR-0002 rule 5 "Amounts and costs" (cap-022-arch).
- SA-Q72: new decision 12 fixes the `data` of `compute`, and new decision 13 fixes the price selection and its `prices=` id.
- SA-Q73: new decision 14 says which prices files `compute` reads.
- ADR-0006, ADR-0007 and ADR-0011 each gain one pointer line in their Status. Their own text is not edited.

Pointer (Architect/Design, subtask cap-024-arch, 2026-12-13). The run manifest's `prices` field (decision 13) is built from decision 14's reads without `instruments.yaml`, only when both heads are present, through one shared read path that `compute` also calls. `compute`'s own order and results do not change (ADR-0030 decisions 1 to 3). The text below is not edited.

Amended 2026-12-13 (Architect/Design, subtask cap-023-arch). This answers design item A-023-2 from the BA/PM Definition-of-Ready re-check of CAP-023 (context `cap-023`, note 20261213T101426Z-ba-pm-decision-f5dfc9ed). The new text is decision 15 and the entries marked "(cap-023-arch)". It refuses no input that a writer accepts today, and no writer, reader or stored file changes.
- A-023-2 (a): three new breach types, and two new fields `sector` and `country` on every breach entry (decision 12 reshaped, decision 15).
- A-023-2 (b): the three concentration limits join `limits`.
- A-023-2 (c): `data` gains two keys, `concentration` (weight-based, `null` under `WEIGHTS_UNAVAILABLE`) and `exposure_gaps` (as is).
- A-023-2 (d): confirmed. A coverage share below 0% in an overdraft book is shown as computed.

Pointer (Architect/Design, subtask arch-030-031, 2026-12-14). ADR-0033 decision 2 applies decision 9 to the CAP-030 blocks. Each of the five weight-based kinds exits 0 with one `WEIGHTS_UNAVAILABLE` and holds one fixed no-figure line. `concentration` also keeps its gap counts and gap ids, and no limit or breach line is shown. A block that shows a breach type also shows that type's limit from `limits`. `EXCESS_LABELS_UNAVAILABLE` goes with `cash-buckets` only. No figure is added. The text below is not edited.

Pointer (Architect/Design, task arch-046-041, 2026-12-18; CAP-046). Under decision 12's "later tickets add keys", ADR-0036 decision 1 adds `accounts` to `compute`'s `data`, right after `prices`. It holds one entry `{account, as_of, age, stale}` per positions `accounts[]` entry, sorted by `account`, "as is" under `WEIGHTS_UNAVAILABLE`. `age` is computed by the same civil-day count as the price ages and may be negative for an as-of before the snapshot. `stale` follows decision 6 with `stale_positions_days`. The text below is not edited.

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
- (gf-arch8) **Which currency.** A selected close is valued in that close's own `currency` field, and a cash row in its own `currency`. `prices set` already refuses a close whose currency differs from the instrument's master currency (`CURRENCY_MISMATCH`, ADR-0026), so the two agree when the close is written. The classification therefore reads only the policy (`base_currency`), the position version and the price selection. The selection's canonical JSON (the `prices=` ref, ADR-0006) must therefore hold each selected close's date and `currency`, and each selected rate's date and pair; CAP-022 builds it that way. It never reads `instruments.yaml`. A block that only classifies rows (`inbox`, `stale`) needs no `instruments=` ref. The six valuation blocks keep `instruments=` for sleeves and exposures (ADR-0010).
- (gf-arch85) **`FIGURE_OUT_OF_RANGE`.** A row that has its close and rate is still unvalued, with reason `FIGURE_OUT_OF_RANGE`, when its value in the base currency is outside the row bound of ADR-0002 rule 5 (gf-arch85). That is when the value is not finite, its magnitude is 1e13 or more, or it is 0 while none of the row's stored figures is 0 (an underflow). Examples: a close of 1e22, or a close of 131071 digits, which `prices set` accepts (gf-arch81).
  - A row gets the first reason that applies, in the order `PRICE_NEVER`, `FX_NEVER`, `FIGURE_OUT_OF_RANGE`.
  - Such a row is treated like the other two reasons. It counts in M and not in N (decision 4), it is excluded from V, and it is listed with its stored figures, which are shown as their stored strings and never formatted (ADR-0002 rule 5, gf-arch85).
  - Like the other reasons, it is a value in `data`, not a registered code.
  - Not a refusal: the book is valid, and the owner corrects the figure with the writer that wrote it.

**3. Weights cover the valued rows only.** Portfolio value `V` is the sum of the valued holdings and the valued cash, in the base currency. Every weight-based figure uses `V`: weights, drift, cap at market, cash buckets and concentration. An unvalued row is excluded from both the numerator and the denominator. It is never filled in, never valued at cost and never valued at zero (invariant 6).

**4. Valuation coverage.** Coverage is a count of rows: "valued N of M holdings (x.xx%)", where M counts position rows plus cash rows. It is not a share of value, because an unvalued row has no market value and its cost basis may itself need a missing rate, while a count is always defined.
- The `coverage` block gains a "Valuation coverage" section. It gives the count, and lists each unvalued row with its account, instrument (or cash currency), quantity, cost basis in its own currency, and reason. The cost basis shows the owner the size of the gap without a conversion.
- When coverage is below 100%, the body of each of `weights`, `drift`, `caps`, `cash-buckets` and `concentration` carries one fixed line, rendered by the core: `Excludes N unvalued holdings (see coverage).` The line sits inside the block, so `verify` covers it. A reader of a single block cannot mistake a partial total for the whole portfolio.
- The measure (a count of rows) is the Architect's choice. BA/PM may change it. Owner preference: `UNKNOWN - verify`.
- (gf-arch9) **"Below 100%" is decided on the counts**: N < M, never the rounded share. Coverage has no policy limit, so the ADR-0002 breach rounding does not apply to it. With 199999 of 200000 rows valued, the share prints "100.00%", and each block still carries the exclusion line. A gap is never hidden by rounding (invariant 6).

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
- (gf-arch8) **Confirmed by the owner** (second decision set, item 5A): flagged stale only past `stale_price_days`, with the date and age always shown. The reading above is now the decision, not an interpretation. For accounts the same strictly-greater rule applies with `stale_positions_days` (45 by default): an account snapshot 45 days old is `ok`, 46 days old is `stale`.

**7. M0 policy schema 1 additions (amends ADR-0006).**
- `cash.excess_must_be_labelled`: optional boolean, **default `false`**.
  - With `false`, the `cash-buckets` block shows excess cash as an amount, with no breach.
  - With `true` set explicitly in M0, every excess is reported as an unlabelled-excess breach, because labels cannot exist before M1. `policy validate` and `policy set` then return the warning `EXCESS_LABELS_UNAVAILABLE` (exit 0). The owner's explicit choice is honoured, not refused.
  - (cap-022-arch) Decision 11 sets the buckets, when the breach is raised, and the warning's message, `file` and `field` in `compute`.
- `monitoring`: an optional block with `stale_price_days` (default **7**) and `stale_positions_days` (default **45**). Each is an integer of 0 or more. This is the design 9.1 `monitoring` block cut to the two fields M0 uses. Its other fields (`price_move_day_pct`, `drawdown_from_peak_pct`, `stale_dossier_days`, `stale_valuation_days`) arrive additively in M2 and M3. Unknown keys inside `monitoring` are refused in M0, the same as everywhere in the policy.
- **Defaults are materialised.** `policy set` writes the stored version with every defaulted field explicit. `policy validate` lists the defaults it applied in `data.defaults_applied[]`. So a stored policy version never relies on a default, and the `policy=` ref is a complete input. Changing a default later cannot change what an existing version means.
- The M0 preset writes `excess_must_be_labelled: false` and both thresholds explicitly.
- **M1 hand-off.** Turning labelling on for an existing book is a policy change through the decision journal (design 9.1), not a silent change of default. Whether M1 makes `true` the default for new policies is for the M1 cash-labels ADR to decide.

**8. Cash rows and the `cash` sleeve (gf-arch8).** Position-version cash rows are not instruments, so `instruments.yaml` gives them no sleeve. Yet the design 9.1 example policy lists a `{id: cash, target: 0.10}` sleeve inside targets that sum to 1. Without a rule, that sleeve would always weigh 0 and drift by minus its target.
- When the policy has a sleeve with id `cash`, every valued cash row counts in that sleeve's weight, next to any instrument whose `sleeve` is `cash` (for example a money-market fund). Its drift is judged like any other sleeve's.
- When the policy has no `cash` sleeve, valued cash rows count in `V` and in no sleeve. `compute` and the `weights` block show them as one fixed line, "Cash (no sleeve)", with its weight. It is not a gap and not a breach: cash is known data, and the owner chose not to target it. Sleeve weights then sum to less than 1 by exactly that line.
- Cash buckets are unchanged. Permanent cash and excess are still computed from the cash rows alone (design 9.1). A money-market fund in the `cash` sleeve counts toward the sleeve's weight but not toward the cash buckets.
- `cash` is not reserved otherwise. A `cash` sleeve may name vehicles, and `policy validate` adds no rule and no code.
- This is an Architect default. BA/PM may change it with CAP-022.

**9. When no weight-based figure can be computed (gf-arch85, A-022-1).** The weight-based figures are the decision 3 list: weights (with the "Cash (no sleeve)" line), drift, cap at market, cash buckets, and concentration with its coverage shares (decision 10). `compute` reports them only when V is above 0 and every weight, drift and share among them is inside the share domain of ADR-0002 rule 5 (gf-arch85), a magnitude below 1e9. The cash bucket amounts need no domain check, because the row bound keeps them in range. Otherwise it reports none of them. It exits 0, and `warnings[]` holds exactly one `WEIGHTS_UNAVAILABLE`, a warning (exit null), with no `file`, `line` or `field`.
- Its message is fixed. When V is not above 0, it reads `portfolio value is not above 0, so no weight-based figure is computed`. When V is above 0 and a share is out of range, it reads `a share is out of the range compute can show, so no weight-based figure is computed`. The hint is the Tech Lead's.
- `compute` still reports V, the valuation coverage, the unvalued rows, the price selection with dates and ages, and the concentration gap lists with their counts (decision 10). Gap lists and "below 100%" are decided on counts, so they need no V.
  - (cap-023-arch) In `data` the gap lists are the key `exposure_gaps`, which stays as is, and the concentration figures are the key `concentration`, which is `null` (decision 15).
- No breach is raised, because nothing is judged.
- The usual case is a book with positions and no prices yet: every row is `PRICE_NEVER` and V is 0. Others are a negative cash row (an overdraft, ADR-0018 `CASH_NEGATIVE`) that brings V to 0 or below, or so near 0 that a weight leaves the share domain, and a sleeve target so near 0 that its relative drift leaves it. The last two are degenerate books, and the warning names them.
- With M = 0 (a position version with no rows), coverage is the count alone, "valued 0 of 0 holdings", with no share, and V is 0.
- CAP-022 registers the code (`warning`). It is an Architect default; BA/PM may change it.

**10. Concentration coverage and cash rows (gf-arch85, A-023-1).** Each dimension (sector, country, currency) is computed over the valued rows only, the decision 3 scope, with V as the denominator.
- **A gap.** A gap in a dimension is a held instrument with at least one valued row and no owner-confirmed map for that dimension. Nothing stands in for a missing map, and the master `currency` never stands in for `exposures.currency` (invariant 6). A gap adds 0 to every name in the dimension. It is listed once per instrument.
- **The coverage measure is a share of V.** Coverage of a dimension = (V − the value of the gap instruments' valued rows) / V. It is shown through `formatWeight`, with the gap count beside it.
- **"Below 100%" is decided on the count:** at least one gap, never the rounded share (decision 4, ADR-0002 rule 5 "Not rounded").
- **Unvalued instruments are outside this scope.** They have no value, so they are in neither part of the share and are not gaps here. They are already counted by valuation coverage, and the fixed exclusion line of decision 4 covers the concentration blocks. When the price arrives, a missing map shows up as a gap.
- **Why a share of V, when decision 4 uses a count.** Decision 4 counts because an unvalued row has no value. Every row in this scope has one, so that reason does not apply. The limits are shares of V (ADR-0027: "No single sector is more than 30% of the portfolio, looking through the funds"), so coverage on the same base tells the owner how much of V the figure sees. A count misleads in a passive core: with five instruments and one unmapped world fund at 60% of V, a count reads 80% and the share reads 40%.
- **Cash rows in sector and country.** A valued cash row has no sector or country, and that is known, not missing. So it adds to no name, it is not a gap, and it counts as covered. Each of the two dimensions shows it as one fixed line, "Cash (no sector)" and "Cash (no country)", with its share of V, as decision 8 does for sleeves.
  - The line is not a name. It is never tested against `sector_max` or `country_max`.
  - It is not a data key. In `--json` it is its own field, outside the per-name totals (ADR-0002 rule 3, gf-arch16), so a sector named "Cash (no sector)" in the master cannot meet it.
  - The names' shares plus the cash line equal the coverage share (within 1e-9).
- **Cash rows in currency.** A valued cash row counts under its own `currency` at its value in the base currency. It is known data, so it is not a gap. A negative cash row lowers its currency's share: the figure is net exposure. A money-market fund is an instrument, so it needs its own `exposures.currency` map like any other.
- **The non-base currency share** is the sum of the shares of every currency name other than `base_currency`, from instrument maps and cash rows together. Names are compared with `base_currency` byte for byte. The sum runs in a fixed order, which the Tech Lead plan names.
  - `limits.non_base_currency_max` is tested on that sum (ADR-0027: "at most 75% of the portfolio is outside the euro"). It goes through `toBasisPoints` on both sides (ADR-0002 rule 5).
  - The share of each currency is shown and is not tested. Sector and country are tested per name.
- **Why cash this way.** The ADR-0027 preset sets `non_base_currency_max` to "equity's share plus its 5 pp band", on the stated premise that bonds and cash are held in euros. So cash must count in the currency figure by its own currency: cash held in dollars is outside the euro. A cash gap in sector and country would hold coverage below 100% in every book that holds cash, with nothing the owner could fix. A gap that can never close teaches the owner to ignore gaps, as a preset that breaches at target teaches the owner to ignore breaches (ADR-0027). A named "Cash" bucket would let a large cash balance breach `sector_max`, but cash is judged by the `cash` sleeve and the cash buckets (decision 8).
- When decision 9 applies, no share or coverage share is shown. The gap lists and counts still are.
- (cap-023-arch) Decision 15 fixes how these figures and their breaches appear in `compute`'s `data`.
- This is an Architect default. BA/PM may change it with CAP-023.

**11. Cash buckets and the unlabelled-excess breach (cap-022-arch; SA-Q70, SA-Q71).** Let C be the valued cash total: the sum of the valued cash rows, in the base currency. A fund in the `cash` sleeve is not in C (decision 8). Let F = `cash.floor` × V, the reserve the policy asks for.
- **The buckets.** The branch is decided on the unrounded binary64 values:
  - when C ≥ F: permanent = F, excess = C − F, shortfall = 0;
  - when C < F: permanent = C, excess = 0, shortfall = F − C.

  So permanent + excess = C, and excess and shortfall are never both above 0. Each is shown through `formatAmount`.
  - The design 9.1 sentence ("Permanent cash is the floor times portfolio value. Cash above that is excess") holds whenever cash covers the floor. Below the floor, the permanent bucket is the cash actually held, and the gap is the shortfall.
  - A negative C (a net overdraft) gives a permanent bucket equal to C, below 0, and a shortfall of F − C.
  - Measured (Node v26.12.1, V 1000, floor 0.05): C 100 gives 50.00, 50.00, 0.00 (CAP-022 criterion 8); C 40 gives 40.00, 0.00, 10.00; C −20 gives −20.00, 0.00, 70.00; C 0 gives 0.00, 0.00, 50.00.
- **Why.** With the ADR-0027 preset, cash at 4% of V is inside the `cash` band (3.75% to 6.25%) and below the 5% floor. So cash below the floor is a normal state, not a degenerate one. "Permanent = F" in that state would show a reserve larger than the cash held, beside a negative excess that the M1 labels would then have to label.
- **No floor breach in M0.** The shortfall is an amount, with no breach and no warning (ADR-0002 rule 5, "Cash floor"). The design's `CASH_FLOOR` breach belongs to a later milestone, and it can read this figure.
- **Range.** C and F are each below 2e19 in magnitude (ADR-0002 rule 5, "Sums need no check"), so F − C is below 4e19, under the formatter limit of 1e21. The cash buckets stay weight-based (decision 9), so under `WEIGHTS_UNAVAILABLE` none is reported.
- **The unlabelled-excess breach.** It applies only with `excess_must_be_labelled: true` set explicitly (decision 7).
  - It is raised only when the excess as displayed is above 0.00, that is, when `formatAmount(excess)` is not `"0.00"`. Excess is never below 0 under the bucket rule, so this means the amount rounds to at least 0.01. This is the owner's decision 1A (third set) applied to an amount: the breach flag and the printed figure cannot disagree. The rule is in ADR-0002 rule 5, "Amounts and costs" (cap-022-arch).
  - Measured (Node v26.12.1): floor 0.29, V 100 and C 29 give F = 28.999999999999996 and excess 3.552713678800501e-15, displayed `"0.00"`, so no breach. C 29.01 gives `"0.01"`, a breach.
  - It is one breach for the book, not one per cash row, because the buckets are portfolio-wide.
  - Under `WEIGHTS_UNAVAILABLE` there is no bucket, so there is no breach.
- **The warning.** `EXCESS_LABELS_UNAVAILABLE` stays one code from one function (`excessWarnings` in `src/core/policy/check.ts`), shared by `policy validate`, `policy set` and `compute`.
  - `compute` returns it whenever the policy version in use has `excess_must_be_labelled: true`. That includes a run under `WEIGHTS_UNAVAILABLE` and a run whose excess displays `"0.00"`, because the warning is a fact about the policy, not about the figures.
  - `file` is the stored policy version path, `policy/<NNNN>-<id16>.yaml`, as `policy validate` with no file already gives it. `field` is `cash.excess_must_be_labelled`. There is no `line`.
  - The message changes for all three commands. The registered text, `cash excess labels arrive in M1; until then no excess cash is checked`, is false beside this breach. The new fixed text is `cash excess labels arrive in M1; until then any excess cash is reported as a breach`. BA/PM may reword it (messages may improve, ADR-0007), as long as it stays one fixed ASCII text shared by the three commands.
  - The old text is pinned in `test/core/policy/check.test.ts` (the `EXCESS_LABELS_UNAVAILABLE (ADR-0017)` case, near line 401 at main 43bc461). Changing it is a declared existing-test edit in CAP-022, signed off by the owner by name before merge, the same route as CAP-022 criteria 13 and 21.
  - Fallback if the owner declines that edit: `compute` passes its own message (the new text) with the same code, and the policy commands keep the old one.
- This is an Architect default. BA/PM may change it with CAP-022. The owner's preference for the bucket rule below the floor is `UNKNOWN - verify`, and it does not block CAP-022.

**12. The result of `compute` (cap-022-arch; SA-Q72).** Agents read `compute --json` (the Portfolio Analyst, the Bookkeeper), CAP-023 extends it, and the CAP-030 blocks show the same figures. Its `data` is fixed here, as ADR-0007 (gf-arch22) fixed the `data` of `positions diff`.
- **Rules for every key.**
  - Non-integer figures are decimal strings (ADR-0002 rule 4). Amounts come from `formatAmount` and percentages from `formatWeight`. A key that holds `formatWeight` output ends in `_pct` (a share or a relative drift, in percent) or `_pp` (an absolute drift, in percentage points). Counts and ages are integers. Stored figures are their stored strings (ADR-0002 rule 5, gf-arch85).
  - No object is keyed by data. Each per-instrument, per-sleeve, per-account or per-currency figure is a list entry that carries its key as a field (ADR-0002 rule 3, gf-arch16).
  - Every list is sorted by its key fields, in order, with `byCodeUnit` (ADR-0002 rule 3). Sleeves are sorted by id, not kept in policy order.
  - Every success has the same key set. A weight-based key (decision 9) is `null` under `WEIGHTS_UNAVAILABLE`, never absent. A list with no entry is `[]`.
  - Later tickets add keys, as CAP-023 adds `concentration` in the same list form. Renaming or reshaping a key below needs an amendment here.
  - (cap-023-arch) CAP-023 adds `concentration` and `exposure_gaps`, adds three fields to `limits` and two fields to every `breaches` entry (decision 15).
- **The keys on exit 0.**

  | Key | Value | Under `WEIGHTS_UNAVAILABLE` |
  |---|---|---|
  | `inputs` | `{policy, positions, prices}`: the policy head id and the positions head id (each `sha256:<64hex>`), and the selection id (decision 13). These are the `policy=`, `positions=` and `prices=` refs that a block of the same as-of carries (ADR-0010). | as is |
  | `base_currency` | the policy's `base_currency` | as is |
  | `prices` | `{closes, fx}`: the entries of decision 13, each with two more fields, `age` (whole days, decision 1) and `stale` (a boolean, decision 6) | as is |
  | `value` | V, through `formatAmount` | as is |
  | `coverage` | `{valued, holdings, share_pct}`: N, M and `formatWeight(N / M)`. `share_pct` is `null` when M = 0. | as is |
  | `unvalued` | `{positions, cash}`. Each entry is the stored row as it is, plus `reason` (`PRICE_NEVER`, `FX_NEVER` or `FIGURE_OUT_OF_RANGE`). Position entries are `{account, instrument, quantity, cost_basis, currency, reason}`, sorted by (account, instrument). Cash entries are `{account, currency, amount, reason}`, sorted by (account, currency). | as is |
  | `no_sleeve` | the ids of the held instruments that have at least one valued row and no policy sleeve: no `sleeve` in the master, no master entry, or a sleeve the policy lacks. Sorted. | as is |
  | `limits` | `{drift_abs_pp, drift_rel_pct, position_max_at_market_pct}`: `formatWeight` of `abs_pp / 100`, `rel_pct / 100` and `position_max_at_market`. A limit whose side is 1e9 or more is `null`, because no value can exceed it (ADR-0002 rule 5, gf-arch85). (cap-023-arch) Plus `sector_max_pct`, `country_max_pct` and `non_base_currency_max_pct` (decision 15). | as is |
  | `weights` | `{positions, sleeves, cash_no_sleeve}`, below | `null` |
  | `cash_buckets` | `{cash, permanent, excess, shortfall}`: the decision 11 amounts, where `cash` is C | `null` |
  | (cap-023-arch) `concentration` | `{sector, country, currency, non_base_pct}` (decision 15) | `null` |
  | (cap-023-arch) `exposure_gaps` | `{sector, country, currency}`, each a sorted list of instrument ids (decision 15) | as is |
  | `breaches` | the list below | `[]` |

- **`weights.positions`.** One entry per position as BA/PM defines it in SA-Q69, valued rows only.
  - If a position is one instrument summed over its accounts (the System Analyst's recommendation), an entry is `{instrument, value, weight_pct}`, sorted by instrument.
  - If a position is one row, an entry is `{account, instrument, value, weight_pct}`, sorted by (account, instrument).
  - A cash row is never an entry.
- **`weights.sleeves`.** One entry per policy sleeve: `{sleeve, target_pct, value, weight_pct, drift_pp, drift_rel_pct}`. `drift_rel_pct` is `null` for a sleeve with target 0. No relative drift is computed, shown, judged or domain-checked for that sleeve (ADR-0002 rule 5 table, "sleeve with target > 0").
- **`weights.cash_no_sleeve`.** `{value, weight_pct}` when the policy has no `cash` sleeve, also when no cash is valued (`"0.00"`). `null` when the policy has a `cash` sleeve. It is its own field, so a sleeve with the id "Cash (no sleeve)" cannot meet it. Whether text mode prints the line at 0.00 is BA/PM's call (SA-Q79). The JSON field is there either way.
- **`breaches`.** Each entry is `{type, sleeve, account, instrument}`. The fields that do not apply are `null`.
  - `type` is `drift_abs`, `drift_rel`, `cap_at_market` or `cash_excess`.
  - A drift breach names its `sleeve`. A cap breach names its `instrument`, and also its `account` if SA-Q69 makes a position a row. A `cash_excess` breach names nothing.
  - Entries are sorted by `type` in the order just listed, then by the subject fields.
  - (cap-023-arch) Each entry is now `{type, sleeve, account, instrument, sector, country}`, and `type` gains `sector_max`, `country_max` and `non_base_currency_max`, sorted after `cash_excess` in that order. CAP-022's four types carry `sector: null` and `country: null` (decision 15).
- **Warnings.** The book gate's `OUT_OF_BAND_PENDING` warnings come first (`src/cli/main.ts`), then `EXCESS_LABELS_UNAVAILABLE`, then `WEIGHTS_UNAVAILABLE`.
- **On exit 2,** `data` holds no figure. It is `{}`, or only what the failing read already returns, such as `data.missing` on a head's `FILE_MISSING` (ADR-0026).
- **Text mode.** One line per figure, each starting with fixed text, in `data` order. The Tech Lead plan names the lines, and the fixed texts for a `null` limit and a `null` relative drift. No figure is ever written in exponent form. Sleeve ids and account ids are owner text, so a line with more than one field writes them in the quoted form (ADR-0007, gf-arch51).
- **Why the head ids are in `data`.** Every figure then names the stored inputs it came from, as a block's begin line does. An id depends on the version bytes, `origin` included. So a golden file built through `storeLedgered` differs from one built through setup (CAP-043). Each golden file pins its own book.
- **Why `instruments=` is not in `inputs`.** Its canonical form holds the whole master entry of each held instrument (ADR-0010), and `compute` keeps only the id and the sleeve (NFR-15). CAP-030 builds it for the blocks.

**13. The price selection and the `prices=` id (cap-022-arch; SA-Q72).** The selection of decision 1 is the object below. Its id is `sha256:` followed by the hex SHA-256 of its canonical JSON (ADR-0002 rule 4) in UTF-8.

  `{closes: [{instrument, date, close, currency, source}], fx: [{base, quote, date, rate, source}]}`

- **`closes`.** One entry per held instrument (in any row of the position version) that has a selected close: the latest close dated on or before the as-of. `date` is the date of the prices file. `close`, `currency` and `source` are the stored strings. One entry serves every account that holds the instrument. Sorted by `instrument`.
- **A held instrument with no selected close has no entry.** Its `PRICE_NEVER` follows from the `positions=` ref and the selection, and a close added for it changes the id in any case.
- **`fx`.** One entry per needed currency that has a selected rate.
  - The needed currencies are the `currency` of each selected close and of each cash row, minus `base_currency`.
  - The entry is the latest rate on or before the as-of whose `base` is that currency and whose `quote` is `base_currency` (the gf-arch81 pointer above). Sorted by `base`.
  - A currency still needs its rate when its close leads to `FIGURE_OUT_OF_RANGE`, because that reason comes after `FX_NEVER`.
- **Not in the selection:** a close dated after the as-of; a close for an instrument that is not held; a rate for a currency that nothing needs; the inverse pair and every other pair; ages and stale flags, which depend on the as-of and the policy rather than on the price files; and a correction history (ADR-0015).
- **So,** adding a close dated after the as-of, a close for an instrument that is not held, or a rate that nothing needs leaves the id unchanged. Adding a newer close for a held instrument, or a newer needed rate, on or before the as-of changes it (CAP-022 criterion 15). An empty selection, `{"closes":[],"fx":[]}`, has an id like any other.
- These are the fields ADR-0015 names (`instrument`, `close`, `currency`, `source`, and the FX equivalent), plus the date, which decision 2 (gf-arch8) requires.
- **One builder.** One pure function builds the selection and its id. `compute`, the blocks (CAP-030), the packs (CAP-027, CAP-028), the run manifest's `prices` field and `verify` (CAP-031) all call it. A second builder would let the id drift.

**14. Which prices files `compute` reads (cap-022-arch; SA-Q73).**
- **What is read.** `compute` lists `prices/` once, with the same listing the version reads use (ADR-0006 gf-arch24 and gf-arch41; a link is never followed). It reads each entry named `<date>.yaml`, where `<date>` is a real calendar date (checked by the parser that `prices set --date` uses, as adopt stage 1 does in ADR-0011) on or before the as-of. It reads them in ascending date order, each through the CAP-021 reader (ADR-0011, gf-arch81). It never reads a file dated after the as-of.
- **The first fault ends the command,** as exactly one `FILE_MODIFIED` with the reader's message, the sole error (CAP-022 criterion 17).
  - This holds also for a damaged file whose closes are all superseded by later files. A file that cannot be read cannot be shown to be superseded. So `compute` fails closed, and its exit code does not depend on what the other files hold.
  - An entry with a date name that is not a regular file (a directory or a link) reaches the reader, which gives its `the prices file is not a regular file` fault.
- **Other names are not read.** Examples: `2026-02-30.yaml`, `notes.txt`, `2026-01-05.YAML`. The out-of-band scan reports them (ADR-0011), and their `OUT_OF_BAND_PENDING` warnings reach the output.
- **The folder.** A missing `prices/`, or a link in its place, holds no files, so every held instrument is `PRICE_NEVER`. A `prices/` that exists but cannot be listed is one `FILE_MODIFIED`, `file: prices`, with the message `the directory cannot be listed (<ERRNO>)`, as for a version folder (CAP-082).
- **The read order.** `.capdesk/state.yaml`, the policy version, the position version, `instruments.yaml`, the `prices/` listing, then the prices files by date. The first fault in this order is the sole error.
- **NFR-15.** The files are parsed one after the other, and each parse is dropped before the next. Only the latest close per held instrument and the latest rate per pair whose `quote` is `base_currency` are kept. So what is kept does not grow with the number of dates.
- **Cost.** Every date on or before the as-of is read on every `compute`. The wall time on a book with years of dates is `UNKNOWN - verify`. No NFR sets a time target (`perf_p95_ms` is `n/a`). The Tech Lead measures one realistic shape and records it, never asserted. An index or a cache is a later change, and it must keep the selection and the exit codes stated here.

**15. Concentration in `data`, and its breaches (cap-023-arch; A-023-2).** CAP-023 builds decision 10 into `compute`. Decision 10 keeps what the figures mean. This decision fixes the keys, the limits and the breach entries. The decision 12 rules for every key still hold.

- **(a) Breach types and the subject fields.**
  - Three new types, each named after the policy limit it tests: `sector_max`, `country_max` and `non_base_currency_max`.
  - They sort after `cash_excess`, in that order. The full order is `drift_abs`, `drift_rel`, `cap_at_market`, `cash_excess`, `sector_max`, `country_max`, `non_base_currency_max`. CAP-022's entries keep their order among themselves.
  - Every entry gains two fields, `sector` and `country`, and is now `{type, sleeve, account, instrument, sector, country}`. A `sector_max` breach names its sector in `sector`. A `country_max` breach names its country in `country`. A `non_base_currency_max` breach names nothing, like `cash_excess`, because it is one breach for the book on the summed share (decision 10). Fields that do not apply are `null`, on CAP-022's four types too.
  - One `sector_max` entry per sector name whose share, through `toBasisPoints`, is strictly greater than `sector_max` through `toBasisPoints` (ADR-0002 rule 5). `country_max` is the same per country name. At most one `non_base_currency_max` entry. The "Cash (no sector)" and "Cash (no country)" lines and the per-currency shares are never tested (decision 10).
  - Within a type, entries sort by their one subject field with `byCodeUnit`: `sleeve`, `instrument`, `sector` or `country`.
  - Text mode: `breach: sector_max, sector: "<name>"`, `breach: country_max, country: "<name>"` and `breach: non_base_currency_max`. A sector or country name is owner text from the master, so it is written in the quoted form, as a sleeve id is (ADR-0007, gf-arch51). CAP-022's breach lines keep their bytes.
  - **Why a field per subject kind.** Decision 12 already names each subject by its kind (`sleeve`, `account`, `instrument`), so the field name tells the reader what the subject is, without reading `type`. One generic `name` field would sit beside the master's own `name` field, the instrument's display name. An agent that looks it up as an instrument name would make a silent mistake.

- **(b) The three limits go in `limits`.** `limits` gains `sector_max_pct`, `country_max_pct` and `non_base_currency_max_pct`: `formatWeight` of `limits.sector_max`, `limits.country_max` and `limits.non_base_currency_max`, through the same 1e9 rule as the other limits. Policy schema 1 reads each as a number from 0 to 1 (`src/core/policy/schema.ts`), so none of them is `null` under that schema. The rule stays one rule. `limits` stays as is under `WEIGHTS_UNAVAILABLE`.
  - Text mode: CAP-022's `limits:` line keeps its bytes. The three limits get one new line right after it, and the Tech Lead plan names its fixed text.
  - **Why.** Every limit that `compute` judges is in one key, shown even when nothing is judged, and each breach type maps to one `limits` field. Inside `concentration` the limits would be `null` under `WEIGHTS_UNAVAILABLE`, or that key would need a null rule of its own.

- **(c) Two keys: `concentration`, weight-based, and `exposure_gaps`, as is.**
  - **`exposure_gaps`** is `{sector, country, currency}`. Each is the list of instrument ids that are gaps in that dimension (decision 10), sorted with `byCodeUnit`, `[]` when there is none. The gap count is the length of the list. There is no separate count field, as with `no_sleeve`. It stays as is under `WEIGHTS_UNAVAILABLE`.
  - **`concentration`** is `{sector, country, currency, non_base_pct}`. It is `null` as a whole under `WEIGHTS_UNAVAILABLE`, and no concentration breach is raised then (decision 9).
    - `sector` and `country` are each `{names, cash, coverage_pct}`.
    - `currency` is `{names, coverage_pct}`. It has no cash field, because a cash row counts under its own currency (decision 10).
    - `names` holds one entry per name, `{name, value, share_pct}`, sorted by `name` with `byCodeUnit`. It is `[]` when no name is in scope.
    - `cash` is `{value, share_pct}`: C (decision 11) through `formatAmount`, and C / V through `formatWeight`. It is there also when no cash is valued (`"0.00"`), as `cash_no_sleeve` is. It is its own field, never an entry of `names`.
    - `coverage_pct` is `formatWeight((V − G) / V)`, where G is the value of the gap instruments' valued rows (decision 10).
    - `non_base_pct` is `formatWeight` of the non-base sum of decision 10.
  - **Which names are listed.** A name is listed when it is in that dimension's map of at least one held instrument with at least one valued row. For currency, a name is also listed when it is the `currency` of a valued cash row. A name whose share is 0 is listed, for example `energy: 0` in a map. Names are compared code unit by code unit, and nothing is normalised (case, spaces, Unicode form), so `Technology` and `technology` are two names. The names are data keys, held so that no name reaches an inherited member (ADR-0002 rule 3, gf-arch16).
  - **The figures.** An instrument's value is the sum of its valued rows in the base currency, the `weights.positions` value. A name's value is the sum, over the instruments whose map holds the name, of the instrument's value times the map's share for that name. For currency it also includes the value of the valued cash rows in that currency. `share_pct` is `formatWeight(name value / V)`: one division per name, as for a sleeve weight. The summation order is the Tech Lead plan's (decision 10), and the golden files pin it. The non-base share is the sum of the unrounded per-currency shares (decision 10), not a sum of values divided once.
  - **Range.** Each value here is a sum of valued rows, each below 1e13 in magnitude, times shares from 0 to 1. A position version holds fewer than 1e6 rows (ADR-0002 rule 5, "Sums need no check"). So every name value is below 1e19 in magnitude, under the formatter limit of 1e21, and needs no check. Every share, cash line, coverage share and the non-base share is in the decision 9 domain check.
  - **Why two keys.** Decision 12 keeps one rule: a weight-based key is `null` as a whole under `WEIGHTS_UNAVAILABLE`. The gap lists sit beside it, as `no_sleeve` sits beside `weights`. One mixed key would need a list of which of its fields go `null`, and every reader would have to learn it.
  - **Why a `value` on each name.** Every other weight-based entry carries its amount beside its share (`weights.positions`, `weights.sleeves`, `cash_no_sleeve`). It also fixes the share as one division of a summed value by V, so two builders cannot round it differently.

- **(d) Confirmed: a coverage share below 0% is shown as computed.** In a book with V above 0 and a net overdraft, decision 10's formula can give coverage below 0%. With V 1000.00, an unmapped instrument worth 5000.00 and cash −4000.00, sector coverage is `"-400.00"` with 1 gap. In the same kind of book a sector share can be above 100% and a currency share below 0%. Each is shown as computed, as a weight above 100% is. Decision 9 stops only a figure outside the domain. Coverage is never above 100%: a close, a rate and a quantity are each above 0 (`src/core/prices/file.ts`, ADR-0026), so G is 0 or more.

- **Text mode.** One line per figure, in `data` order, each starting with fixed text. The Tech Lead plan names the lines. Each dimension's coverage line shows its gap count beside it (decision 10). Under `WEIGHTS_UNAVAILABLE` the concentration lines are one fixed line, and the gap counts and gap lines are still written. A name is owner text, so it is written in the quoted form.
- **Not an owner item.** Every figure is derived on each read. Nothing a writer accepts is refused, and no stored file changes.
- This is an Architect default. BA/PM may change it with CAP-023.

## Alternatives

- **Refuse `compute` while any holding is unvalued.** Rejected by the owner (SA-Q7). One missing price would block every status pack.
- **Value an unvalued holding at cost, or at zero.** Rejected. Cost is a guess about market value (invariant 6), and zero silently inflates every other weight.
- **Coverage as a share of value, using cost basis for the unvalued rows.** Rejected for M0. It mixes cost with market value, and the cost basis may need the very FX rate that is missing. It can be added beside the count later.
- **Write missing prices to `unknowns.yaml`.** Rejected. A read command would have to write, or entries would stay behind after the price arrived. Derived gaps are always current.
- **Flag every price not dated on the as-of.** Rejected (see the reading in decision 6).
- **Apply defaults at read time without storing them.** Rejected. The M1 default change would quietly alter what old policy versions mean, and verify of an old block would depend on the core's version.
- **Refuse `excess_must_be_labelled: true` in M0.** Rejected. That is stricter than the owner's decision, which sets a default, not a ban.
- (gf-arch8) **Require a `cash` sleeve in every policy.** Rejected. An owner who holds no deliberate cash would have to invent a target. The "Cash (no sleeve)" line covers that case without a new refusal.
- (gf-arch8) **Value a close in the instrument's master currency.** Rejected. The `inbox` and `stale` blocks would then need an `instruments=` ref only to learn a currency the price selection already records (SA-Q39).
- (gf-arch85) **Refuse `compute` (exit 2) on a figure out of range, or when V is not above 0.** Rejected. One bad row, or a book with no prices yet, would block every status pack. The owner rejected that for missing prices (SA-Q7).
- (gf-arch85) **Value an out-of-range row at a clamped figure.** Rejected. That is a guess (invariant 6).
- (gf-arch85) **Report partial weight-based figures when V is above 0 and only some shares leave the domain.** Rejected. A reader cannot tell which figures are whole. The cases are degenerate, and the warning names them.
- (gf-arch85) **Concentration coverage as a count of instruments.** Rejected. Every row in scope has a value, and a count hides how much of V an unmapped fund holds (decision 10).
- (gf-arch85) **Count unvalued instruments in concentration coverage.** Rejected. They have no value to weigh, and valuation coverage already counts them.
- (gf-arch85) **Cash rows as sector and country gaps.** Rejected. Coverage would stay below 100% in any book with cash, with nothing the owner could fix.
- (gf-arch85) **Cash as a named sector or country bucket.** Rejected. A large cash balance would breach `sector_max` or `country_max`, which judge look-through risk, not cash.
- (gf-arch85) **Cash outside the currency dimension.** Rejected. It contradicts the ADR-0027 premise for `non_base_currency_max`, and dollar cash is currency risk.
- (gf-arch85) **Test `non_base_currency_max` per currency.** Rejected. The preset sentence limits the total outside the euro.
- (cap-022-arch) **Permanent = F always, with a negative excess below the floor** (SA-Q70 option a). Rejected. It shows a reserve larger than the cash held, and the M1 labels would meet a negative excess.
- (cap-022-arch) **A permanent bucket held at 0 or above when cash is negative.** Rejected. The buckets would no longer add up to the cash total, and the overdraft would show nowhere in them.
- (cap-022-arch) **Judge the unlabelled excess on the unrounded amount.** Rejected. A displayed 0.00 would be a breach (3.55e-15 measured), the disagreement that decision 1A removed for shares.
- (cap-022-arch) **A message of its own for `compute` as the first choice.** Not chosen. It leaves a false message in the policy commands. It is kept as the fallback in decision 11.
- (cap-022-arch) **Read prices files newest first and stop once every needed close and rate is selected.** Rejected. A damaged older file would pass only while every held instrument has a newer close, so the exit code would depend on which instruments are priced.
- (cap-022-arch) **Refuse a `prices/` name that is not a real date.** Rejected. `compute` is a read, the scan already reports the name, and a stray file would block every status pack.
- (cap-022-arch) **Objects keyed by sleeve or instrument in `data`.** Rejected. They carry the gf-arch16 hazards, and lists keep one sort rule.
- (cap-022-arch) **Sleeves in policy order.** Rejected. ADR-0002 rule 3 sorts every output list with `byCodeUnit`, and an exception would need its own rule.
- (cap-022-arch) **Leave the weight-based keys out under `WEIGHTS_UNAVAILABLE`.** Rejected. A reader would need two shapes for one command. `positions diff` keeps one key set too (ADR-0007, gf-arch22).
- (cap-022-arch) **Hash ages and stale flags in the selection.** Rejected. They are not read from the price files. The as-of and the `policy=` ref already fix them.
- (cap-022-arch) **List each held instrument with no close in the selection, as `null`.** Rejected. It repeats what the `positions=` ref gives, and it changes nothing about which edits move the id.
- (cap-023-arch) **One generic `name` field on every breach entry** (BA/PM's suggested default). Rejected. It reads like the master's `name` field, and the field no longer says what kind of subject it holds. Its gain, one field instead of two, is small.
- (cap-023-arch) **Put the sector or country in the `instrument` field.** Rejected. No reshape, but a reader would look a sector up as an instrument id.
- (cap-023-arch) **A separate breach list inside `concentration`.** Rejected. No CAP-022 entry would change, but a reader who asks "is anything in breach?" would have to read two lists, and decision 12's one sort rule would split in two.
- (cap-023-arch) **Different key sets per breach type.** Rejected. One list would hold two shapes.
- (cap-023-arch) **The three limits inside `concentration`.** Rejected. They would be `null` under `WEIGHTS_UNAVAILABLE`, or the key would need its own null rule, and the limits would sit in two places.
- (cap-023-arch) **One mixed `concentration` key whose shares are `null` and whose gap lists stay** (BA/PM's suggested default). Rejected. Decision 12's "a weight-based key is `null` as a whole" would gain an exception that every reader must learn. Its gain, one key per dimension, is small.
- (cap-023-arch) **A `gap_count` field beside each gap list.** Rejected. It repeats the list's length, two fields could disagree, and `no_sleeve` has none. Text mode still prints the count.
- (cap-023-arch) **Names with a share and no `value`.** Not chosen. It would leave open whether a share is one division of a summed value or a sum of per-instrument shares, which round differently, and it breaks the amount-beside-share pattern of `weights`.
- (cap-023-arch) **Leave out names whose share is 0.** Rejected. It hides owner-confirmed data, and it would need a rule for which 0 counts (exact or after rounding).
- (cap-023-arch) **Fold names by case or Unicode form.** Rejected. That guesses that two owner names mean one thing. The owner fixes the master.

## Consequences

- CAP-022 currently says "`excess_must_be_labelled: true` shows a breach" and treats missing prices as gaps without the coverage line. BA/PM aligns it, and any stale-block ticket gains the status column. This ADR edits no ticket.
- The FEAT-004 and FEAT-006 behaviour rows for SA-Q7, SA-Q16 and SA-Q17 can point here (System Analyst).
- Golden files are needed for: a `PRICE_NEVER` row; an `FX_NEVER` row; a cash row in a currency with no rate; a stale close used for valuation; the boundary cases (age equal to the threshold is `ok`, threshold + 1 is `stale`); a policy with defaults materialised; and the `EXCESS_LABELS_UNAVAILABLE` warning.
- NFR-01: ages and judgement are pure functions of the as-of and stored inputs. NFR-10: a negative threshold or a non-integer is refused with exit 2, naming the field.
- Begin lines do not change, because no ref is added.
- (gf-arch8) Decision 8 adds rows to CAP-022's scope: cash in the `cash` sleeve, the "Cash (no sleeve)" line, and a money-market fund counted in the sleeve but not in the buckets. Golden files are needed for a policy with a `cash` sleeve and for one without. FEAT-004's behaviour table gains the two cases (System Analyst). This ADR edits no ticket.
- (gf-arch9) Breach tests in CAP-022 (drift bands, cap at market) and CAP-023 (concentration) follow ADR-0002 rule 5 "Breach comparisons": `toBasisPoints` on both sides, with strictly greater meaning a breach. Golden files need the boundary case for each test, where a value equal to its limit after rounding is not a breach. This ADR edits no ticket.
- (gf-arch85) CAP-022 adds `FIGURE_OUT_OF_RANGE` (decision 2), decision 9, and the `WEIGHTS_UNAVAILABLE` registration. That moves the `test/core/codes.test.ts` count by 1, a declared pin edit. Golden files or cases are needed for:
  - a close of 1e22;
  - a 131071-digit close;
  - the row bound, where 9999999999999.99 is valued and 1e13 is not;
  - every row `PRICE_NEVER`;
  - cash that brings V to 0;
  - a sleeve target of 1e-12;
  - `drift_band.abs_pp` of 1e14;
  - a position version with no rows.

  NFR-10 then holds for `compute` as a whole: no book that the writers accept ends in `INTERNAL_ERROR`.
- (gf-arch85) CAP-023 builds decision 10. Golden files are needed for:
  - a book with cash and every instrument mapped (coverage 100.00%, with the two cash lines);
  - dollar cash in the non-base share;
  - the count-against-value case;
  - an unvalued unmapped instrument, which is not a gap;
  - the non-base sum over its limit while each currency is under it;
  - decision 9 with gaps listed.

  FEAT-004's behaviour table gains these cases (System Analyst). This ADR edits no ticket.
- (cap-022-arch) CAP-022 builds decisions 11 to 14. BA/PM words the criteria, and this ADR edits no ticket. The scope line "permanent = floor x V; the rest is excess" now reads as decision 11. Cases needed:
  - the buckets at V 1000 and floor 0.05: C 40 gives permanent 40.00, excess 0.00, shortfall 10.00; C −20 gives −20.00, 0.00, 70.00;
  - an explicit `true` with floor 0.29, V 100 and C 29: excess `"0.00"`, no breach, and `EXCESS_LABELS_UNAVAILABLE` with the decision 11 `file`, `field` and message; with C 29.01: excess `"0.01"` and exactly 1 `cash_excess` breach;
  - an explicit `true` on a book under `WEIGHTS_UNAVAILABLE`: `warnings[]` holds `EXCESS_LABELS_UNAVAILABLE`, then `WEIGHTS_UNAVAILABLE`, and no breach;
  - the same `data` key set in a run with weights and in a run under `WEIGHTS_UNAVAILABLE`, with `weights` and `cash_buckets` `null` in the second;
  - a sleeve with the id "Cash (no sleeve)" beside the `cash_no_sleeve` field; a target-0 sleeve with `drift_rel_pct: null`; `drift_band.abs_pp` 1e14 with `limits.drift_abs_pp: null`;
  - the selection id of a small book equal to the SHA-256 of a hand-written canonical JSON; a rate that nothing needs leaves the id unchanged, and a newer needed rate changes it (beside criterion 15);
  - a damaged prices file dated before the as-of, all of whose closes are superseded: exit 2, exactly 1 `FILE_MODIFIED`; a damaged file dated after the as-of: exit 0; `prices/notes.txt` and `prices/2026-02-30.yaml`: exit 0 with `OUT_OF_BAND_PENDING`; no `prices/`: every held instrument `PRICE_NEVER`; a `prices/` that cannot be listed: one `FILE_MODIFIED`, `file: prices`.
- (cap-022-arch) The `EXCESS_LABELS_UNAVAILABLE` message change edits one existing test (`test/core/policy/check.test.ts`), a declared existing-test edit that the owner signs off by name before merge. `docs/commands.md` gains the `compute` section with the decision 12 `data`.
- (cap-022-arch) CAP-023 adds `concentration` to `data` in the decision 12 list form. CAP-027, CAP-028, CAP-030 and CAP-031 call the one selection builder of decision 13. BA/PM aligns those tickets; this ADR edits none.
- (cap-022-arch) NFRs: NFR-01 (the selection's canonical JSON and the list orders), NFR-10 (the folder fault and the fail-closed read) and NFR-15 (one parse at a time, bounded state). Each stays with the Tech Lead, its owner of record. No new NFR.
- (cap-023-arch) CAP-023 builds decision 15. BA/PM words criteria 3, 5, 13, 14 and 15 on it, and this ADR edits no ticket. Under `WEIGHTS_UNAVAILABLE` a criterion reads `concentration: null` and the lists in `exposure_gaps`. Cases needed, beyond the decision 10 list:
  - a `sector_max` breach entry `{type: "sector_max", sleeve: null, account: null, instrument: null, sector: "technology", country: null}`, and the full breach order across all seven types in one book;
  - the overdraft book of decision 15 (d): sector `coverage_pct` `"-400.00"` with 1 gap;
  - a map holding a name at share 0, listed at `"0.00"`; `Technology` and `technology` as two entries;
  - the same `data` key set with and without `WEIGHTS_UNAVAILABLE`, with `concentration` `null` and `exposure_gaps` filled in the second.
- (cap-023-arch) Existing-test edits, read at main e2e64537. CAP-023 declares them in its Tech Lead plan, and the owner signs them off by name before merge, as for CAP-022:
  - the three golden files `test/fixtures/compute/{example,cash-sleeve,no-cash-sleeve}.golden.json`: the two new keys, the three new `limits` fields, and `sector` and `country` on every breach entry; and `example.golden.txt`, which gains the new lines while its existing lines keep their bytes;
  - `test/cli/compute.test.ts`: the `KEYS` list (two more keys), the `cash_excess` entry (near line 227) and the `data.limits` pin (near line 496);
  - `test/cli/compute-golden.test.ts`: the four breach pins (near lines 100, 161, 182 and 194);
  - `test/core/compute/figures.test.ts`: the two breach pins (near lines 355 and 374) and the `limits` pin (near line 582).

  The text-mode `limits:` pin (near line 509 of `test/cli/compute.test.ts`) and the CAP-022 breach lines keep their bytes. `docs/commands.md` gains the new keys, fields and breach types in its `compute` section.
- (cap-023-arch) CAP-030's `concentration` block shows the same figures. It is not built, so nothing changes there now.
- (cap-023-arch) NFRs: NFR-01 (sorted lists, the fixed summation order, golden files) and NFR-15 (exposure maps kept for held instruments only, CAP-023 criterion 7). Each stays with the Tech Lead, its owner of record. No new NFR.

## Rollback

Before M7: change the rules, regenerate the golden files, and supersede this ADR. Stored policy versions keep their explicit fields, so the defaults can change without migrating them. After M7, a change of meaning for a stored field needs a schema bump (ADR-0006).

(gf-arch85) Decisions 9 and 10 and the reason `FIGURE_OUT_OF_RANGE` are derived on every read and stored nowhere. To change them, amend here, change CAP-022 and CAP-023, and regenerate the golden files. No book data moves. Rendered blocks in stored artifacts give `BLOCK_STALE` as a warning on a later `verify` (ADR-0003).

(cap-022-arch) Decisions 11, 12 and 14 are derived on every read and stored nowhere. To change them, amend here, change CAP-022, and regenerate the golden files. Reverting the warning message is one string and the one test. Decision 13 is the costly one: the `prices=` id is stored in rendered blocks and run manifests, so a change to the selection form moves every id, and every stored artifact then gives a `BLOCK_STALE` warning on a later `verify` (ADR-0010). Change it before the owner stores the first status pack, or accept those warnings. No book data moves either way.

(cap-023-arch) Decision 15 is derived on every read and stored nowhere. To change it, amend here, change CAP-023 and the tests above, and regenerate the golden files. No book data moves. It is a two-way decision.
