---
id: 20261201T195224Z-architect-design-decision-5fb3b4ea
kind: decision
by: architect-design
at: 2026-12-01T19:52:24.270Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - CAP-023
  - CAP-025
  - CAP-050
  - NFR-10
supersedes: 
seal: sha256:cb8ee4dc399fdd848a5ec953d92319c31d806499aff6d2403a047069fb162b45
---

Architect/Design, subtask gf-arch85, 2026-12-01. Rules design items A-022-1 and A-023-1 from the BA/PM DoR pass (context `gf-plan91`, note 20261201T193805Z-ba-pm-decision-68ab523a) and names a build order for the CAP-025 / CAP-050 cycle.

Inputs:
- tickets CAP-022, CAP-023, CAP-025, CAP-050 and CAP-026; FEAT-004;
- ADR-0002 rule 5 (gf-arch7, gf-arch9) and rule 3 (gf-arch16); ADR-0006 (instruments, gf-arch81); ADR-0011 (gf-arch81 E5); ADR-0017; ADR-0018 (`CASH_NEGATIVE`); ADR-0026; ADR-0027; ADR-0013;
- NFR-10 and NFR-15; design section 9.1;
- the gf-arch81 note 7a3c4e58 (its open question).

Code read at local main df8f6f1 with `git show`: `src/core/model/num.ts`, `src/core/positions/{rows,version}.ts`, `src/core/policy/schema.ts`, `src/core/instruments/master.ts`, `src/core/codes.ts`, `src/cli/commands.ts`.

## A-022-1: the number domain of `compute`

**Ruling: a check on the read side. It refuses nothing, and no writer or reader changes.** ADR-0002 rule 5, "The domain of `compute`" (gf-arch85), and ADR-0017 decisions 2 and 9 (gf-arch85).
1. **Arithmetic stays binary64.** There is no decimal arithmetic and no significant-digit bound. Each stored figure is converted once, by `Number()` of its stored string, in one `num.ts` function. Digits past the 15th to 17th are rounded to the nearest double, which rule 5 already accepts for every operation. ECMA-262 leaves more than 20 significant digits implementation-defined. V8 rounds correctly (measured), and one vector row pins it on the CI matrix.
2. **Stored figures are shown as their stored strings**: quantity, cost basis, cash amount, close and rate. `num.ts` formats computed figures only, so no stored figure of any length reaches a formatter. Rule 5 sets no display precision for a close or a rate, and 2 dp would show a rate of 0.000038 as "0.00".
3. **Row bound 1e13.** A row whose value in the base currency is not finite, has a magnitude of 1e13 or more, or is 0 while none of its stored figures is 0 (an underflow) is unvalued with reason `FIGURE_OUT_OF_RANGE`.
   - Reason order: `PRICE_NEVER`, then `FX_NEVER`, then `FIGURE_OUT_OF_RANGE`.
   - The row counts in M and not in N, is excluded from V, and is listed with its stored strings.
   - The reason is a value in `data`, not a registered code.
   - Why 1e13: the spacing of doubles there is about 0.002, so cents hold.
4. **Sums need no check.** A version holds fewer than 1e6 rows (at least 21 bytes of key names per row, under the 16 MiB read bound), so V, the cash total, permanent cash and excess are each below 2e19, under the 1e21 formatter limit.
5. **Share domain: magnitude below 1e9** for every weight-based value side: weights, the cash lines, both drifts, the position weight, the concentration shares and the coverage shares. `toBasisPoints` then stays below 1e13, which is safe.
6. **Weights unavailable (ADR-0017 decision 9).** When V is not above 0, or any share is outside the domain, no weight-based figure is reported. The result:
   - exit 0;
   - exactly one warning `WEIGHTS_UNAVAILABLE`, with no `file`, `line` or `field`;
   - fixed messages: `portfolio value is not above 0, so no weight-based figure is computed`, or `a share is out of the range compute can show, so no weight-based figure is computed`;
   - no breach.

   V, the valuation coverage, the unvalued rows, the selection with its ages, and the gap lists are still reported. The usual case is a book with positions and no prices yet (V = 0). The degenerate cases are a negative cash row that brings V to 0 or near it, and a target near 0. CAP-022 registers the code: +1 to the `codes.test.ts` count, a declared pin edit.
7. **A limit side of 1e9 or more** (`drift_band.abs_pp` or `rel_pct` of 1e11 or more; schema 1 has no upper bound) cannot be exceeded. It raises no breach and never reaches a formatter. Where it is shown, the Tech Lead plan names one fixed text for it.
8. **M = 0** (a version with no rows): coverage is the count alone, "valued 0 of 0 holdings", with no share.
9. **Existing writer refusals: none changes.** No new refusal is added anywhere.

Result: no book the writers accept ends `compute` in `INTERNAL_ERROR` (NFR-10). A formatter's `RangeError` stays a programming-error guard.

Rejected:
- Decimal arithmetic in `compute`: weights and shares divide, so it needs a new rounding rule and new vectors, and binary64 already meets NFR-01.
- A write-side length or magnitude bound in `prices set`, `positions import`, `positions add` and adopt: an owner item in four writers and the stored-version readers, and it still leaves V at or below 0, V near 0 and the drift bands.
- An exit-2 refusal in `compute`: one bad row would block every status pack, which the owner rejected in SA-Q7.
- A 15- or 20-digit bound, or truncating to 20 digits: both change real data, such as 18-dp quantities, for no gain.
- Catching `RangeError`: the domain would become accidental.
- Clamping a figure: a guess.
- Partial weight figures: a reader cannot tell which are whole.

## A-023-1: concentration coverage and cash rows (ADR-0017 decision 10)

**(a) Coverage is a share of V, decided "below 100%" on the gap count, over valued rows only.**
- A gap in a dimension is a held instrument with at least one valued row and no owner-confirmed map. It adds 0 to every name, and the master `currency` never stands in.
- Coverage = (V − the value of the gap instruments' valued rows) / V, shown through `formatWeight` with the gap count beside it.
- Below 100% means at least one gap. The share is never rounded for this test (ADR-0002 "Not rounded").
- Unvalued instruments are outside this scope. They are in neither part of the share and are not gaps here. Valuation coverage and the decision 4 exclusion line already cover them.
- Why a share and not a count:
  - Decision 4 counts only because unvalued rows have no value. Every row in this scope has one.
  - The limits are shares of V (ADR-0027: "of the portfolio, looking through the funds").
  - A count misleads. With five instruments and one unmapped fund at 60% of V, a count reads 80% and the share reads 40%.

**(b) Cash rows.**
- **Sector and country.** A valued cash row is outside both. It adds to no name, is not a gap, and counts as covered, because its exposure is known to be none. Each dimension shows one fixed line, "Cash (no sector)" and "Cash (no country)", with its share of V, as ADR-0017 decision 8 does with "Cash (no sleeve)".
  - The line is never tested against `sector_max` or `country_max`.
  - In JSON it is its own field, not a data key (ADR-0002 rule 3, gf-arch16).
  - The names plus the line equal the coverage share (within 1e-9).
- **Currency.** A valued cash row counts under its own `currency` at its base value. It is not a gap. A negative cash row lowers its currency's share (net exposure).
- **Non-base currency share.** The sum of the shares of every currency name other than `base_currency`, compared byte for byte, from instrument maps and cash rows together, summed in a fixed order. `non_base_currency_max` is tested on that sum through `toBasisPoints`. Per-currency shares are shown and not tested.
- When decision 9 applies, no shares are shown. The gap lists and counts still are.

Grounds:
- ADR-0027 sets `non_base_currency_max` to "equity's share plus its 5 pp band" on the premise that bonds and cash are in euros. So cash counts by its own currency, and dollar cash is outside the euro.
- A cash gap in sector or country could never close, and a gap that never closes teaches the owner to ignore gaps (the ADR-0027 reasoning for breaches).
- A named "Cash" sector would let a large cash balance breach `sector_max`. Cash is judged by the `cash` sleeve and the cash buckets.

This matches the BA/PM lean, and adds three things: the valued-rows scope, the cash lines, and the test on the non-base sum.

## CAP-025 and CAP-050: build order CAP-050, then CAP-025

- CAP-050 needs CAP-025 only for `RUN_NOT_OPEN`. That is the shared run-state check (ADR-0013: "any command given `--run`"; ADR-0026 group 2). The first ticket that takes `--run` on an existing run needs it, not the ticket that adds `abandon` and the finish outcome. CAP-026 already has it in scope ("a run that is not open gives `RUN_NOT_OPEN`"), depends only on CAP-005, CAP-009 and CAP-024, and sits at M0 map step 4, before CAP-033 (step 6) and CAP-050.
- So:
  - CAP-026 builds and registers `RUN_NOT_OPEN` and the shared open-run check;
  - CAP-050 drops CAP-025 and gains CAP-026;
  - CAP-033 gains CAP-026, because `artifact submit --run` must refuse a run that is not open;
  - CAP-025 keeps CAP-050, for criteria 5 and 6, and gains CAP-026. Its criterion 2 runs `capdesk context ... --run`, which is CAP-026's command, and CAP-025 does not list it today.
- The order is CAP-050, then CAP-025 in parallel with CAP-051. The critical path does not lengthen: CAP-051 waits on CAP-050 anyway, and CAP-025 runs beside it.
- A split is not needed. Moving CAP-025 criteria 5 and 6 into a follow-on would add a ticket and gain nothing, because nothing needs CAP-025 before CAP-050.
- BA/PM may give `RUN_NOT_OPEN` to CAP-033 instead, if CAP-033 is pulled before CAP-026. The rule is one owner of the check, which every `--run` command reuses.

## Owner items

**None.** Neither ruling refuses input that a writer accepts today, and no writer refusal changes. Every new case exits 0 with a reported result.

Conditional, only if the Orchestrator reads owner decision 11 ("an instrument never priced is excluded from weights") as limited to missing prices, so that excluding a row for another cause needs the owner:

X1. "A row whose base-currency value is not finite, is 1e13 or more in magnitude, or underflows to 0 is excluded from V and listed as unvalued with reason `FIGURE_OUT_OF_RANGE`, like a never-priced row. It refuses nothing: `compute` exits 0, and no writer changes."

My reading is that decision 11 already covers it. The figure is unusable in the same way a missing price is.

## ADR places changed (all marked gf-arch85)

- ADR-0002:
  - a Status paragraph;
  - rule 5, a new paragraph "The domain of `compute`", after the `toBasisPoints` vectors;
  - 5 Alternatives, 1 Consequences entry, 1 Rollback line.
- ADR-0017:
  - a Status paragraph;
  - decision 2, a `FIGURE_OUT_OF_RANGE` bullet;
  - a new decision 9 (weights unavailable, `WEIGHTS_UNAVAILABLE`) and a new decision 10 (concentration coverage and cash rows);
  - 9 Alternatives, 2 Consequences entries, 1 Rollback paragraph.
- ADR-0026: a Status pointer (the new warning and the reason). The table is unchanged.

## BA/PM re-word list

CAP-022:
1. Scope: replace the A-022-1 open item with the ruling (ADR-0002 rule 5 gf-arch85; ADR-0017 decisions 2 and 9). Add:
   - stored figures shown as stored strings;
   - the row bound 1e13 and `FIGURE_OUT_OF_RANGE`, with the reason order;
   - the share domain 1e9 and `WEIGHTS_UNAVAILABLE`, with its two fixed messages;
   - a limit side of 1e9 or more: no breach and never formatted;
   - M = 0;
   - the conversion vector row in `num.test.ts`;
   - the registration (+1 to the codes.test.ts count, a declared pin edit).
2. The unvalued-row bullet and criterion 4: quantity and cost basis are shown as stored strings.
3. NFRs touched: replace "criterion to follow the ruling" with the new criteria numbers.
4. New criteria (proposed):
   - (a) A held close "10000000000000000000000" (1e22), and in a second book a close of 131071 digits: exit 0, the row is `FIGURE_OUT_OF_RANGE`, listed with its stored strings and excluded from V, and there is no `INTERNAL_ERROR`.
   - (b) Row values 9999999999999.99 and 1e13 in the base currency: the first is valued and the second is `FIGURE_OUT_OF_RANGE`.
   - (c) Four holdings, all `PRICE_NEVER`: exit 0, exactly one `WEIGHTS_UNAVAILABLE` with the first message, "valued 0 of 4 holdings (0.00%)", no weight-based figure and no breach. A holding of 1000.00 EUR with cash "-1000.00" EUR gives the same, with V "0.00".
   - (d) A sleeve target of 1e-12, with targets summing to 1: the second message. `drift_band.abs_pp` of 1e14: exit 0, weights reported, and no absolute-band breach.
   - (e) A head with no rows: "valued 0 of 0 holdings", no share, and `WEIGHTS_UNAVAILABLE`.
   - (f) A quantity "0.1234567" and a rate "0.000038": shown exactly as stored.
5. Size: L at its top already. If the Tech Lead sizes it XL, take the existing split (cash buckets and the cap at market out).

CAP-023:
1. Scope: replace the A-023-1 open item with ADR-0017 decision 10:
   - the valued-rows scope;
   - a gap is a valued instrument with no map;
   - coverage is a share of V, with "below 100%" decided on the gap count;
   - unvalued instruments are not gaps here;
   - cash is outside sector and country, counted as covered, with the fixed lines "Cash (no sector)" and "Cash (no country)" as their own JSON fields;
   - cash counts in currency by its own currency;
   - the non-base share is the sum over non-base names, tested on the sum; per-currency shares are shown and not tested;
   - with `WEIGHTS_UNAVAILABLE`, no shares, but the gap lists stay.
2. Criterion 1: give the figure. For example, V 1000.00 with the unmapped instrument at 200.00 gives sector coverage "80.00%" and 1 gap.
3. Criterion 5: the non-base fixture is on the summed share.
4. New criteria (proposed):
   - (a) every instrument mapped and EUR cash 50.00 of V 1000.00: sector and country coverage 100.00%, no gap, each cash line 5.00%, and the names plus the line sum to 1 within 1e-9;
   - (b) USD cash 100.00 of V 1000.00, with everything else in EUR: non-base share 10.00%;
   - (c) five instruments, with the unmapped one at 60% of V: coverage 40.00% and 1 gap;
   - (d) an unvalued instrument with no sector map: not a sector gap, and coverage unchanged;
   - (e) two non-base currencies, each under `non_base_currency_max`, whose sum is 1 bp over it: exactly 1 breach;
   - (f) a valued instrument with no sector map, worth 1000.00 EUR, and EUR cash "-1000.00", so V is 0: `WEIGHTS_UNAVAILABLE`, no share and no coverage share, and the sector gap list still holds that instrument, with a count of 1.
5. Size: M. Re-size if the criteria count pushes it.

CAP-025:
1. Dependencies: keep CAP-050 (criteria 5 and 6). Add CAP-026, for criterion 2's `context --run` and the `RUN_NOT_OPEN` it builds.
2. Scope, first bullet: `RUN_NOT_OPEN` is built by CAP-026, and this ticket checks it on a finished run (criterion 2). Optionally add an abandoned run, which this ticket creates.
3. Readiness: build after CAP-050, beside CAP-051.

CAP-050:
1. Dependencies: drop CAP-025 and add CAP-026 (the shared open-run check and `RUN_NOT_OPEN`).
2. Optional criterion: a dry run with `--run` naming a finished run exits 2 with `RUN_NOT_OPEN`, records no proposal, and leaves the book unchanged.
3. The pending gf-plan91 follow-up stands: criterion 4 gains the refused-import form.

Neighbours, for BA/PM:
- CAP-026 confirms it registers `RUN_NOT_OPEN` and the shared check.
- CAP-033 gains the CAP-026 dependency.
- The M0 path map: step 7 becomes "CAP-050 after CAP-033 (and CAP-026)", and step 8 gains CAP-025 beside CAP-051.
- FEAT-004 gains the decision 9 and 10 rows (System Analyst).

## NFR impact

- NFR-10: `compute` has 0 `INTERNAL_ERROR` on writer-accepted books. The criteria are CAP-022 (a) to (e). Owner: the Tech Lead.
- NFR-01: unchanged. Every new check is a pure function of stored data, and the conversion is pinned by a vector row.
- NFR-15: unchanged. Echoing stored strings holds only data already parsed.

## Measurements (scratch; Node v26.12.1; num.ts copied from main df8f6f1; not ticket evidence)

- `Number()` of a string just above the 1+2^-53 tie gives 1+2^-52, which is correct rounding. The 20-digit truncation gives 1.
- `Number()` of 131071 nines gives Infinity, and of "0." plus 131069 zeros and "1" gives 0. Both took 0.27 ms.
- Two figures of 1e-200 multiply to 0.
- `formatAmount(2e19)` is "20000000000000000000.00", and `formatAmount(1e21)` throws.
- `toBasisPoints(1e9 - 1)` is 9999999990000, and `toBasisPoints(1e12)` throws.
- `abs_pp` 9e13 gives 9000000000000000 bp, and 1e14 throws.
- A target of 1e-9 gives a relative drift of 999999999, which is fine. A target of 1e-12 throws.
- V = 0.1 + 0.2 - 0.3 makes a 0.1 row weigh 1.8e15.
- The smallest flow cash row is 42 bytes, so at most 399457 rows fit in 16 MiB.

## Open questions

- How `compute` shows a limit side of 1e9 or more: the Tech Lead plan names one fixed text. This is not a blocker.
- The order of products in a row value, and the summation order of the non-base sum: the Tech Lead plan fixes both, and golden files pin them.
- `UNKNOWN - verify`: the conversion vector on Node 24.11.0 and on macOS. The CI matrix proves it.

## Board

- A-022-1 and A-023-1 are settled. CAP-022 and CAP-023 go back to BA/PM for the re-word, then the DoR. They still wait on CAP-021, CAP-014 and CAP-022 as listed.
- I edit no ticket or board.
