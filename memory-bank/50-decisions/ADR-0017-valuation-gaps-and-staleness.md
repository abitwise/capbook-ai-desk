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

## Rollback

Before M7: change the rules, regenerate the golden files, and supersede this ADR. Stored policy versions keep their explicit fields, so the defaults can change without migrating them. After M7, a change of meaning for a stored field needs a schema bump (ADR-0006).

(gf-arch85) Decisions 9 and 10 and the reason `FIGURE_OUT_OF_RANGE` are derived on every read and stored nowhere. To change them, amend here, change CAP-022 and CAP-023, and regenerate the golden files. No book data moves. Rendered blocks in stored artifacts give `BLOCK_STALE` as a warning on a later `verify` (ADR-0003).
