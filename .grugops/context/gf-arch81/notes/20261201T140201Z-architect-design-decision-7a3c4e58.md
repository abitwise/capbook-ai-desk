---
id: 20261201T140201Z-architect-design-decision-7a3c4e58
kind: decision
by: architect-design
at: 2026-12-01T14:02:01.827Z
verified_by: 
confidence: high
refs:
  - CAP-021
  - ADR-0011
  - ADR-0026
  - NFR-15
  - ADR-0006
  - ADR-0015
  - ADR-0017
supersedes: 
seal: sha256:b996cfdf5282029e9dd217801be87e215abf5dff0795b2ab610243b5ca938380
---

Architect/Design, subtask gf-arch81, 2026-12-01. Rules design items E1 to E5 of the CAP-021 Tech Lead plan (context `cap-tl-batch4`, note 20261201T134720Z-tech-lead-decision-7dd271de). Inputs: CAP-021 ticket; ADR-0011 (gf-arch52, gf-arch53 A2 and stages); ADR-0009 (gf-arch76 U1 precedent); ADR-0026 (table, gf-arch13 sign rule, gf-arch22 item 4, gf-arch39 and gf-arch76 sections); ADR-0006 ("Prices and FX", "The write cap", gf-arch42, gf-arch50); ADR-0001 row "YAML parse work (P4)" parts a to h; ADR-0015; ADR-0017; NFR-15. Code read at local main 2f28161 with `git show`: `src/core/instruments/master.ts`, `src/core/book/read.ts`, `src/core/model/yaml.ts`, `src/core/model/num.ts`, `src/core/positions/rows.ts`, `src/core/book/versions.ts`, `src/core/codes.ts`, `test/core/codes.test.ts`.

## Rulings

**E1. The prices-file bound: a write check, no value-length bound. Owner item W1.**
- The ADR-0011 A2 check fails: the largest file `prices set` can write for one date does not fit 16777216 bytes. Closes for every instrument of the largest canonical master are 17893833 bytes, and pairs are unbounded. The A2 fallback "raise the bound" cannot hold, so the bound stays and the writer is capped (the CAP-072 principle, as ADR-0006 "The write cap" and gf-arch76 U1).
- Code: `VERSION_TOO_LARGE`, reused (the gf-arch76 reasoning). Exactly one error, exit 2, no `file`/`line`/`field`, no `data`. Group 5 step 7, on the built bytes, before any write. Exactly 16777216 bytes is accepted.
  - check 1, bytes > 16777216: `the new prices file would be larger than 16777216 bytes`;
  - check 2, bytes <= 16777216 and parseWork > PARSE_WORK_MAX: `the new prices file would need more parse work than the read limit allows`;
  - hint, both: `a prices file holds every close and rate for one date; the limit is 16777216 bytes (16 MiB)`.
  Both checks are needed: minimal rates reach the budget first, and closes reach the bytes first (measurements below).
- Value-length bound: rejected. Alone, it cannot bound the file, because pairs are unbounded. With the write check, it adds a second constant and a second refusal for no case the check misses. A long value costs bytes (counted) and, in double quotes, P4b part d work (counted).
- What W1 refuses: no command at 2f28161 writes a prices file, so nothing accepted today is refused. Against the specified command ("adding is allowed"), W1 refuses an addition that takes one date's file past either limit. Examples: more than about 192841 short-id closes on one date, more than 201366 minimal rates on one date, or the 129th close of 131071 digits. Such a file over 16 MiB but under the budget would parse with `parseBook`, but the A2 read bound refuses it. So without W1 the core writes a file its own read refuses: every later `prices set` and price read for that date fails with `FILE_MODIFIED`, and a git restore brings back the same file.
- NFR-15: the prices file joins the target list (wording below). CAP-021 gets a heavy child test (T5).

**E2. The FX pair form.**
- An argument holding `/` is a pair; any other is an instrument id. The id pattern has no `/`, so the two cannot clash. `USDEUR` is an id.
- Spelling: `<BASE>/<QUOTE>`, `^[A-Z]{3}/[A-Z]{3}$`, for example `USD/EUR`. It writes `{base: USD, quote: EUR, rate: <value>, source: manual}`.
- Meaning: 1 base = rate quote (1 USD = 0.92 EUR). `rate` is the price of `base` in `quote`, as `close` is the price of an instrument in `currency`.
- `--currency` for a pair is the currency the value is in, so it must equal the quote. Otherwise `CURRENCY_MISMATCH`, `field: currency`.
- A malformed pair (`usd/eur`, `USD/EURO`, `USD/`, `USD/EUR/GBP`) and a pair with quote = base (`EUR/EUR`) each give `VALUE_INVALID`, `field: pair`. The field names the argument as the spec does (`<instrument|pair>`, gf-arch22 precedent).
- The master is not read for a pair: no pair check needs it.
- The key is (base, quote). The inverse pair is another key and is not a conflict. Valuation uses only the entry whose `base` is the row's currency and whose `quote` is the policy `base_currency`. It does not invert (1/rate is generally not a terminating decimal) or cross rates. A row with only the inverse rate is `FX_NEVER`. This is the ADR-0017 pointer for CAP-022.
- Sort: `closes` by `instrument`, `fx` by `base` then `quote`, `byCodeUnit`. Key order: `instrument, close, currency, source` and `base, quote, rate, source`. Both lists are always written (`[]` when empty).
- Group 5, by form (faults at steps 2-4 listed together; a step 2 fault skips step 4):
  1. the master read, close only;
  2. close: `INSTRUMENT_UNKNOWN` `instrument`; pair: the form, then quote = base, `VALUE_INVALID` `pair`;
  3. value: `DECIMAL_INVALID`, else `VALUE_INVALID`, `value`;
  4. currency: equal to the master's (close) or the quote (pair), `CURRENCY_MISMATCH` `currency`;
  5. the file read (E5);
  6. re-set (E4) or `PRICE_CONFLICT`;
  7. build, write check (E1), write.
- Confirmed from the plan: the fields `instrument`, `value`, `date`, `currency`; `--date` via `isIsoDate` and `--currency` via `^[A-Z]{3}$`, both `FLAG_VALUE_INVALID` in step 1.

**E3. A non-decimal value: `DECIMAL_INVALID`, `field: value`.**
- The pattern is checked first, then the sign, as ADR-0026 gf-arch13 rules for figures. `DECIMAL_INVALID` is generic on purpose. Messages are the CSV reader's (rows.ts): `not a decimal number`, or `decimal comma found` with the hint `use '.' as the decimal point`.
- `abc`, `1e3`, `+5`, `.5` and `01` give `DECIMAL_INVALID`. `0`, `0.00`, `-0` and negatives give `VALUE_INVALID` with a range message.
- It is not in CODES at 2f28161 (only the CSV-local type). The first of CAP-017, CAP-020 and CAP-021 to merge registers it (`error`, exit 2): +1 to the codes.test.ts count.
- Not an owner item: the input is refused either way, and only the code is named.

**E4. Identical re-set: `NO_CHANGE`, nothing written. "Identical" is byte-equal strings.**
- Identical means the entry `prices set` would write equals the recorded one with the same key, field by field, byte for byte: value, currency, source.
- The result: the warning `NO_CHANGE`, exit 0, the usual data. No file, no ledger entry, no git call. It is decided at step 6, so step 7 never runs, and it and the write check never both apply. gf-arch22 item 4 gains `prices set`.
- `101.250` over a recorded `101.25` is `PRICE_CONFLICT`. The book's value is the stored string, and the selection id hashes it. Positions compare stored strings too (gf-arch22). ADR-0011 stage 7 must use the same comparison, and with a decimal compare adopt would accept an edit that `prices set` could not have written.
- The conflict message must not call the amounts different. It may name the recorded value, which passed the reader's decimal check. The text is the Tech Lead's. In M0 it does not name `--correct`.
- Not an owner item, in my reading: "a different value" means a different stored string, under the existing stored-string convention. If the Orchestrator reads `101.250` as "the identical value", this becomes owner item W2: a decimal compare at `prices set` plus a byte compare at adopt stage 7, with stage 7 re-worded.

**E5. The read of an existing prices file: confirmed `VERSION_FILE_MAX_BYTES`, passed as a parameter.**
- The read goes through `readBookFile`, then fatal UTF-8, `parseBook` (P4), then the schema.
- The schema:
  - top level: a strict map of exactly `closes` and `fx`, each a list;
  - a close: strict `{instrument (id pattern), close (decimal > 0), currency (^[A-Z]{3}$), source: manual}`;
  - a rate: strict `{base, quote (^[A-Z]{3}$, different), rate (decimal > 0), source: manual}`;
  - no repeated instrument and no repeated pair. Order is not checked, as in adopt stage 4. The master is not checked.
- A missing file is not a fault: it is a new date. A ledgered file that is missing is `FILE_MISSING` at step 2a.
- Every fault is one `FILE_MODIFIED`, `file: prices/<date>.yaml`, no `field`/`line`, the master reader's `FILE_MODIFIED` hint, and is the sole error. Messages:
  - `the prices file is not a regular file`;
  - `the prices file is larger than <N> bytes` (the bound passed);
  - `the prices file cannot be read (<ERRNO>)`;
  - `the prices file is not valid UTF-8`;
  - `the prices file needs more parse work than the limit allows`;
  - `the prices file is not valid YAML`;
  - `the prices file does not fit the prices schema`.
- Step 5: after the input checks, before the conflict. A hand edit stops at step 2a first, so these rows are fail-closed paths. CAP-022 and later readers reuse the reader.

## Owner items

- **W1 (owner decision pending): the `prices set` write cap.**
  - It refuses, with exit 2, `VERSION_TOO_LARGE` and the book unchanged, an addition whose built `prices/<date>.yaml` is over 16777216 bytes (check 1) or over `PARSE_WORK_MAX` (check 2).
  - It refuses nothing accepted today. Real dates are about 0.6% of either limit.
  - It also adds the prices file to NFR-15's target, with a heavy child test in CAP-021.
  - Recommended: approve. If declined, CAP-021 cannot meet its floor ("the core never writes a prices file its own read refuses"), and it stays In Design until the owner picks another way.
  - Lines marked "owner decision pending, W1": ADR-0006 gf-arch81 "The bound"; ADR-0011 A2 gf-arch81; ADR-0026 gf-arch81 E1 bullet and three case rows, the VERSION_TOO_LARGE row; ADR-0015 pointer.
- **W2 (only if the Orchestrator escalates E4):** see E4.
- **Declared test-pin edits** (the plan's list, re-measured after CAP-011):
  - codes.test.ts :147 title, :157 count (+1 `PRICE_CONFLICT`, +1 `DECIMAL_INVALID` if CAP-021 is first), :158-171 union;
  - book.test.ts :155-170 projection and :212-217 mutates.
  - The design moves no other pin. The `VERSION_TOO_LARGE` docs cell keeps its start (codes.test.ts :234-251).

## Measurements

Setup: main 2f28161 src compiled with tsc into scratch; Node 26.12.1; yaml 2.9.1. Files built with `stringifyBook({closes, fx})` in the form above, counted with `parseWork`, parsed with `parseBook`. Each heavy step ran alone in a child at `--max-old-space-size=1536` under `timeout -s KILL 120`. RSS is maxRSS. Scratch only, not ticket evidence; the Tech Lead re-measures with the CAP-021 builder.

Per entry:
- a minimal rate is 76 bytes and counts 716;
- a close is 83 + id length bytes and counts 716 (724 at 128-character ids);
- the frame is 21 bytes and counts 435.

Results:

| Shape | Bytes | Parse work | Peak RSS, time | Result |
|---|---|---|---|---|
| Densest accepted, rates only: 201366 | 15303837 | 144178491 | parse 1288 MiB, 7.4 s; build and serialise 460 MiB, 3.1 s | accepted |
| Rates only: 201367 | 15303913 | 144179207 | parse 94 MiB, 1.1 s | refused by P4 |
| Largest accepted, closes with 4-character ids: 192841 | 16777188 | 138074591 | parse 1248 MiB, 7.1 s; build 461 MiB | accepted |
| Closes: 192842 | 16777275 | | | over the bytes |
| Master (192842 minimal entries) via `readInstruments`, then the 192841-close file, one child | master 12534730 | master 135182257 | 1262 MiB after the master; peak 1467 MiB, 15.4 s | completes |
| Closes for the whole largest master (205676) | 17893833 | 147264451 | | over both |
| Realistic: 1000 closes (12-character ids) and 50 rates | 108166 | 752109 | | accepted |
| One 131071-digit close | 131175 | 524931 | | accepted |

About 128 closes of 131071 digits pass 16 MiB.

## NFR-15 wording proposed (I do not edit NFR files; apply with W1)

Add to the Target list: "(gf-arch81, with W1) `prices/<date>.yaml` at the largest size `prices set` accepts, in the densest shape it writes. That is rates only with minimal values, 201366 entries and 15303837 bytes, where the parse-work budget binds. For closes it is 16777216 bytes or less. A close `prices set` parses the master, then the prices file, one after the other (ADR-0011 gf-arch81). Measured (gf-arch81, scratch): 1288 MiB maxRSS for the rate file; 1467 MiB for the master (192842 entries) then 192841 closes. CAP-021 measures the whole command."

Add to Applies to: "`prices set` (CAP-021); CAP-022 for every prices file it parses."

## ADR places changed (all marked gf-arch81)

- **ADR-0006:**
  - a Status line;
  - a paragraph after "Prices and FX": the form, the meaning of a rate, the sort, and the bound with W1.
- **ADR-0011:**
  - a Status paragraph;
  - stage 4, a pair sub-bullet;
  - stage 7, byte equality;
  - A2, the fallback struck, the write cap (W1), and the CAP-021 read decided;
  - a new paragraph, "Reading a prices file in a command" (the E5 table);
  - 3 Alternatives, 2 Consequences, 1 Rollback.
- **ADR-0026:**
  - a Status paragraph;
  - the `CURRENCY_MISMATCH` prices row, the `FILE_MODIFIED` row and the `VERSION_TOO_LARGE` row;
  - gf-arch22 item 4, `prices set` added;
  - a new section after the `VERSION_TOO_LARGE` cases, "(gf-arch81) `prices set`": E1 to E4, the order table and a 10-row case table;
  - 7 Alternatives, 1 Consequences entry, 1 Rollback.
- **ADR-0015:** a Status pointer (equality, pair, cap).
- **ADR-0017:** a Status pointer (which rate valuation uses).

## BA/PM re-word list for CAP-021 (and neighbours)

1. Scope, command line:
   - define `<pair>` as `<BASE>/<QUOTE>` (1 base = value quote), with `--currency` equal to the quote;
   - the file form: `fx` sorted by base, then quote; both lists always present.
2. Scope, refusals:
   - add a malformed pair or quote = base: `VALUE_INVALID`, `field: pair`;
   - add `--currency` not equal to the quote: `CURRENCY_MISMATCH`, `field: currency`;
   - add a non-decimal value: `DECIMAL_INVALID`, `field: value`, checked before the sign.
   - The field names are fixed: `instrument`, `pair`, `value`, `date`, `currency`.
3. Scope, conflict: "different value" means a different string. The identical re-set moves from the test notes into scope: `NO_CHANGE`, exit 0, no file, ledger entry or commit.
4. Scope, the existing-file read: `VERSION_FILE_MAX_BYTES` as a parameter; the 7 `FILE_MODIFIED` rows (ADR-0011 gf-arch81); a missing file is a new date.
5. Scope (W1, pending): the write check, its two messages and the hint.
6. New criteria:
   - (a) add `USD/EUR 0.92 --currency EUR`: the file content;
   - (b) `--currency USD` on that pair: `CURRENCY_MISMATCH`;
   - (c) `usd/eur` and `EUR/EUR`: `VALUE_INVALID`, `pair`;
   - (d) `abc` and `1,5`: `DECIMAL_INVALID`, `value`;
   - (e) the identical re-set: `NO_CHANGE`, book unchanged;
   - (f) `101.250` over `101.25`: `PRICE_CONFLICT`, 1 error;
   - (g) one read-fault case per row, with a small bound;
   - (h) (W1) check 1 and check 2 with a small bound and budget, and the exactly-at-bound accept;
   - (i) (W1) NFR-15 heavy child, two cases (ADR-0026 gf-arch81 Consequences).
   - Criterion 3 also covers the pair currency.
7. Test notes: drop "Re-setting the identical value is a no-op" (now a criterion), and replace the A2 recommendation with "decided: VERSION_FILE_MAX_BYTES, as a parameter (ADR-0011 gf-arch81)".
8. NFRs touched: add NFR-15 (with W1). Trace: add ADR-0006 (gf-arch81), ADR-0011 (gf-arch81), ADR-0026 (gf-arch81), ADR-0017 (pointer).
9. Size: re-size S to M. There is a first prices reader with 7 rows, two argument forms, a write check, NFR-15 heavy cases and about 13 files. The plan's F1 = 2 and F5 = 2 stand.
10. Neighbours, for BA/PM to word; I edit no ticket:
    - CAP-086: stage 4 pair checks (`VALUE_INVALID` at `fx[i].base`/`fx[i].quote`) and stage 7 byte equality (`101.25` to `101.250` is `PRICE_CONFLICT`);
    - CAP-022: the direct pair only (ADR-0017 pointer) and the shared prices reader;
    - CAP-045: the ADR-0015 pointer.

## Board

The design is settled for E2 to E5. E1 waits on W1. Recommended:
- the Orchestrator takes W1 to the owner;
- BA/PM re-words and re-sizes;
- then In Design -> Ready for Dev (the Orchestrator records it; I do not edit the board), with the W1 lines built only after the owner's ruling. If W1 is declined, CAP-021 returns to In Design.

It still builds after CAP-011 merges (plan R2).

## CAP-011 compatibility

- CAP-021 only adds `currency` to `Instrument`/`readInstruments` (additive). The grugops/ticket-to-pr-CAP-011 branch has not changed `Instrument` yet.
- A pair never reads the master. A close reads it once at step 1, as CAP-011's reader does.
- No ADR-0009 text changes.

## Open questions

- CAP-022: a close, rate or quantity outside binary64 range or precision when reported (`formatAmount` throws at 1e21). The grammar has no length cap for any figure. `UNKNOWN - verify`, for the CAP-022 plan.
- The whole `prices set` command peak under 1536 MiB: `UNKNOWN - verify` until the CAP-021 heavy test runs. Parse-only peaks are above.
