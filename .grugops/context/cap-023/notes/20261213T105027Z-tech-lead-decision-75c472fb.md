---
id: 20261213T105027Z-tech-lead-decision-75c472fb
kind: decision
by: tech-lead
at: 2026-12-13T10:50:27.929Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - EPIC-001
  - FEAT-004
  - ADR-0017
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - FR-04
  - NFR-01
  - NFR-15
  - CAP-022
  - CAP-024
  - CAP-086
  - CAP-140
  - CAP-128
  - 20261213T130200Z-orchestrator-decision-0b2517e1
  - 20261213T103354Z-architect-design-decision-dd5f5866
  - 20261213T103828Z-ba-pm-decision-ad00fe46
  - 20261213T103828Z-ba-pm-observation-fbdc249e
  - 20261213T104907Z-tech-lead-observation-29d138f8
  - memory-bank/plans/tickets/CAP-023.md
supersedes: 
seal: sha256:509f8202ebf28687ad0c173d9da21574f92e97354d6932e0da5c69af332eb627
---

# Tech Lead: CAP-023 scored and planned: senior, sum 10, L, one PR; Ready to Ready for Dev (task cap-023-tl)

This plan follows Orchestrator routing 0b2517e1. It builds on ADR-0017 decision 15 (Architect dd5f5866, observation 1fc8e340) and the BA/PM fold (ad00fe46, observation fbdc249e). Planned at local main 9778bf7e. There is no src or test drift from 723a7d89. Nothing was run. The base facts and line numbers are in observation 29d138f8.

## Score (rubric order)
- **F1 = 2.** 20 files: 5 src (1 new), 1 docs, 1 config, 4 new test files, 2 new golden fixtures, 3 existing test files and 4 existing golden files. The list is under Tasks.
- **F2 = 1.** Decision 15 rules the design. Files, changes, text lines, summation order and Given/When/Then are named below. Two things are left open:
  - the figures of criterion 17's seven-breach book, which the engineer fixes against the stated constraints;
  - the heap headroom with the new code, which is measured, not known.
- **F3 = 2.** Tags:
  - public interface: the `compute --json` contract of decision 12 is reshaped (two keys, three `limits` fields, two breach fields, three types, text lines);
  - money: these portfolio limit breaches are what the owner acts on;
  - test integrity: 14 existing pins and 4 golden files are edited, under `checkpoints.test_integrity: block`;
  - NFR-15 memory.
- **F4 = 1.** A new mix of known patterns:
  - `figures.ts` (sleeve totals in a `Map`, the breaches, the domain check, `toBasisPoints`);
  - `readInstruments` (the read-time cut);
  - `compute-golden.test.ts` (golden files);
  - `compute-heap.test.ts` together with `gapFree` and `bookList` from `instruments-heap.test.ts` (the heavy child);
  - no new dependency.
- **F5 = 2.** Cross-layer: a pure unit, a core reader, the CLI through `run()`, golden files, a heavy child process, and new fixtures.
- **F6 = 2.** A shared contract: decision 12 `data` is read by agents (Portfolio Analyst, Bookkeeper) and by the CAP-030 blocks. The `Breach` type changes for every entry, and the change reaches `computeText`, the three CAP-022 test files and four golden files.

**Sum 10. Level senior. Adapter `grugops-software-engineer-senior`.** Rules 6 (a sum of 8 to 12) and 7 (F3 = 2) fired. Rule 1 did not: the size is L, not XL, and one PR holds it (CAP-022 merged about 30 files as one L PR). Rule 2 did not: F2 is 1. BA/PM's reason for no split stands: the reshape alone delivers nothing to the owner.

## Plan choices named here (BA/PM may overrule; not design)
- **Text lines.** Each line starts with fixed text. Names use the quoted form (`quoteValue`). Instrument ids go through `escapeValue`, as `no sleeve:` does. A `null` limit prints `not checked`.
  - Right after CAP-022's unchanged `limits:` line, the criterion 16 line: `concentration limits: sector max <a>%, country max <b>%, non-base currency max <c>%`.
  - After `cash buckets:`, in `data` order, when `concentration` is not null:
    - one `sector: "<name>", value: <v>, share: <s>%` per name, then `Cash (no sector): value: <v>, share: <s>%`, then `sector coverage: <c>%, gaps: <n>`;
    - the same three for country, with `Cash (no country)`;
    - one `currency: "<name>", value: <v>, share: <s>%` per name, then `currency coverage: <c>%, gaps: <n>`;
    - `non-base currency: <x>%`.
  - When `concentration` is null: the one line `concentration: not computed (see warnings)`.
  - Always: `sector gaps: <n>` and one `sector gap: <id>` per id, then the same for `country` and `currency`. These print under `WEIGHTS_UNAVAILABLE` too.
  - The breach line gains `, sector: "<name>"` or `, country: "<name>"` when that field is not null. So CAP-022's four lines keep their bytes, and `breach: non_base_currency_max` is the bare type.
  - The cash lines print at `0.00` too, as `Cash (no sleeve)` does.
- **Summation order (decisions 10 and 15).**
  - An instrument's value is the `byInstrument` value that CAP-022 already computes (valued rows in (account, instrument) order).
  - A name's value: walk the valued held instruments in `byCodeUnit` id order. For each one, walk its map in `byCodeUnit` name order and add instrument value x share to that name's `Map` total. Currency then adds the valued cash rows in CAP-022's (account, currency) order.
  - `share` = name value / V, one division.
  - G is the sum of the gap instruments' values in id order. `coverage` = (V - G) / V.
  - The cash line is C (CAP-022's `cashTotal`) and C / V.
  - Non-base: start at 0 and add the unrounded share of each currency name other than `base_currency` (compared byte for byte), in `byCodeUnit` name order.
- **The read-time cut.** A new `readHeldInstruments(root, held)` sits in `instruments/master.ts` beside `readInstruments`, which `policy/check.ts` still calls unchanged. It returns only held ids, each `{id, sleeve?, sector?, country?, currency?}`, and each map becomes `[name, share][]` sorted with `byCodeUnit`. The parsed master is released on return.
  - Repeated id: each dimension takes the last entry that carries that map, as `sleeveOf` does today. This is not a new pick rule; CAP-128 replaces both.
- **The aggregation** lives in a new pure `src/core/compute/concentration.ts`, called by `computeFigures`. The engineer may fold it into `figures.ts` and record why.
- **Golden files.** One new pair, `test/fixtures/compute/concentration.golden.json` and `.txt`, for criterion 17's book. It pins every new text line, the seven-type order and the summation order. Criteria 9 to 14 and 18 pin the whole `concentration` and `exposure_gaps` objects with `toEqual`, which is golden strength without one fixture file per criterion (ticket Test notes).

## Tasks
Each new test is red first. Prefer `it.each` with one book per case. A test that builds more than one book, or makes more than 3 writes, declares a literal timeout under the CAP-112 rule (10 to 60 s). The proof is the branch's hosted CI run on every OS leg.

**T1. Held reader (Scope "parse work", NFR-15).** `src/core/instruments/master.ts`: `readHeldInstruments(root, held: ReadonlySet<string>)` returns `{ok: true, instruments}` or `readMaster`'s single fault, unchanged. Leave `readInstruments` as it is.
- G/W/T, in `test/core/instruments/master-held.test.ts` (new):
  - **Given** 3 entries, with held = {B}, and B's sector map `{"9": 0.5, "10": 0.5}` **then** exactly one entry, B, with the sector pairs `[["10", 0.5], ["9", 0.5]]` (code-unit order, not parse order).
  - **Given** a damaged master, **then** the result equals `readInstruments`' result.
  - **Given** an entry with no `exposures`, **then** it has no map fields.

**T2. Figures (decisions 9, 10, 12 and 15).**
- `src/core/compute/concentration.ts` (new, pure): it takes the sorted valued instruments with their values, `exposuresOf`, the valued cash rows `{currency, value}`, C, V and the base. It returns the gap lists, which are computed whatever V is, and the unrounded figures per dimension. Totals are kept in `Map<string, number>`, never in a plain object.
- `src/core/compute/figures.ts`:
  - `Breach` becomes `{type, sleeve, account, instrument, sector, country}` with seven types, and `BREACH_ORDER` gets the three new ones. `breach()` sets `sector` and `country`, `null` by default. The sort key is `sleeve ?? instrument ?? sector ?? country ?? ""`.
  - `ComputeData.limits` gains `sector_max_pct`, `country_max_pct` and `non_base_currency_max_pct` (`limitOf`, `shown`). `ComputeData` gains `concentration` and `exposure_gaps`, between `cash_buckets` and `breaches`.
  - `FiguresInput` gains an optional `exposuresOf` (absent means no maps).
  - `valuedCash` carries its currency.
  - `exposure_gaps` goes into the first `data` literal. `concentration` starts as `null`.
  - After `v > 0`, compute concentration and add these to `sides` before line 306: every name share in all three dimensions, the cash share, the three coverage shares and the non-base sum.
  - After `cash_excess`, push one `sector_max` per sector name where `capOver(share, sectorLimit)`, the same for `country_max`, and one `non_base_currency_max` when `capOver(nonBase, nbLimit)`. The cash lines and the per-currency shares are never tested.
  - Set `data.concentration` through `formatAmount` and `formatWeight`.
- G/W/T, in `test/core/compute/concentration.test.ts` (new; figure level through `computeFigures`):
  - c1: V 1000.00 with an unmapped instrument at 200.00 gives coverage `"80.00"`, gaps `[id]`, and the instrument in no sector name.
  - c3: `sector_max` 0.30 with technology at 0.40 gives exactly the one six-field entry.
  - c4: 0.300051 breaches. 0.300049 does not.
  - c5: for country and for non-base, the share equal to the limit after rounding gives no breach, and 1 bp above gives exactly 1 entry.
  - c6: `{constructor: 0.6, toString: 0.4}` gives two names, `constructor` first.
  - c8: a USD fund with no currency map is a gap, and the non-base share is computed without it.
  - c9: EUR cash 50 of V 1000 gives `cash` `{value: "50.00", share_pct: "5.00"}` and coverage `"100.00"`. Names plus the cash share sum to coverage within 1e-9, unrounded.
  - c10: USD cash 100 EUR of 1000 gives USD `"10.00"`, `non_base_pct` `"10.00"`, no `cash` key and no gap.
  - c11: a 60% gap gives `"40.00"`.
  - c12: a `PRICE_NEVER` unmapped instrument is not a gap.
  - c13: shares 0.10 and 0.1001 give `non_base_pct` `"20.01"` and exactly one `non_base_currency_max` entry.
  - c14: V 0 gives `concentration` `null`, `exposure_gaps.sector` `[id]`, the three limits as is, and `breaches` `[]`.
  - c15: the V 1.00 book gives `SHARE_OUT_OF_RANGE`, `weights`, `cash_buckets` and `concentration` all `null`, and the gap lists as stated.
  - c18: coverage `"-400.00"` with no warning.
  - c19: the four names in the order `Technology`, `energy`, `technology`, `utilities`, with `energy` `"0.00"`/`"0.00"`.
  - Determinism: a fast-check permutation of the positions, the cash rows and the map entry order leaves `canonicalJson(data)` unchanged, as `figures.test.ts:925` does.

**T3. The command.** `src/core/compute/command.ts`: replace `readInstruments` with `readHeldInstruments(root, held)`. Build `sleeveOf` with the same rule and build `exposuresOf`, then pass both. The read order, the faults and the messages do not change.

**T4. CLI text and docs.**
- `src/cli/commands.ts` `computeText`: the lines named above.
- `docs/commands.md` `compute` section (E-5):
  - the `data` keys `concentration` and `exposure_gaps`;
  - the three `limits` fields;
  - the six-field breach entry and its seven types;
  - the text lines above;
  - the `WEIGHTS_UNAVAILABLE` sentence gains `concentration: not computed (see warnings)`, and the gap lines are still written.
- The `computeCommand` summary does not change.

**T5. CLI tests.** `test/cli/compute-concentration.test.ts` (new), through `run()` with `computeBook`. Policies spread `policyOf(...)` with their own `limits`. Entries spread `inst(...)` with `exposures`.
- c1 and c3 through JSON and the text lines.
- c5 and c13, the JSON entries and `breach: non_base_currency_max`.
- c6 exits 0.
- c14: exit 0, the warning's message, `concentration: null`, and a `data` key set equal to criterion 2's. The text has `concentration: not computed (see warnings)`, `sector gaps: 1` and `sector gap: <id>`.
- c15, built through `storeLedgered` as the CAP-022 domain cases were.
- c16: `"30.00"`, `"50.00"` and `"20.00"`, CAP-022's `limits:` line byte-equal, and the next line exactly `concentration limits: sector max 30.00%, country max 50.00%, non-base currency max 20.00%`.
- c17: the 8 entries in order, exactly six keys on each, `stdout` equal to `concentration.golden.json` and `.txt`, and the four CAP-022 breach lines byte-equal. Fixture constraints: abs_pp 5 and rel_pct 25 so that one sleeve breaches abs only and another rel only; one position above the cap; `excess_must_be_labelled: true` with excess above `"0.00"`; sectors `energy` and `Technology` above `sector_max`; one country above `country_max`; the non-base sum above its limit.
- c18 and c19 through JSON.
- c2, the example golden, is in `compute-golden.test.ts` through E-1.

**T6. Heavy child (c7, NFR-15).**
- `test/cli/compute-concentration-heap.test.ts` (new). Start from the `compute-heap.test.ts` builder, but the master is the gap-free block master: `gapFree` entries written through dist `stringifyBook`, 1024 at a time (as `bookList` does in `instruments-heap.test.ts`), with the most entries within both `PARSE_WORK_MAX` and `VERSION_FILE_MAX_BYTES`.
  - Assert the bound before the run: within it, and one more entry over it.
  - The rest is the CAP-022 criterion 18 book as is. `compute --json` runs in a `node --max-old-space-size=1536` child.
  - Pass: exit 0, not 134. Record `maxRSS`, wall time and `concentration === null` in `annotate`; assert none of them. Never skip the test.
- `vitest.config.ts`: add the file to `HEAVY_TEST_FILES` in sorted place.
- `compute-heap.test.ts` is not edited.
- **Headroom check (once, by hand, not committed):** after build, run the same child at `--max-old-space-size=1280`. Exit 0 keeps the CAP-022 band (at least 256 MiB headroom). Record both maxRSS values in the engineer's note. An abort at 1536 is an NFR-15 finding for the Architect, never a test edit. An abort at 1280 alone is recorded as a risk for Security/NFR.

**T7. Existing-test edits. The owner signs "CAP-023 E-1..E-5" by name before merge (test integrity).** Make one commit per E-line: `test(CAP-023): E-n <file> (owner sign-off pending)`. Line numbers are at 9778bf7e. If a merge moves them, re-declare them.
- **E-1** Regenerate four golden files from the built CLI:
  - `test/fixtures/compute/example.golden.json`, `cash-sleeve.golden.json` and `no-cash-sleeve.golden.json`;
  - `example.golden.txt`.
  - Check the diff: it may only add lines, and add trailing commas to existing JSON lines. In `.txt`, every line that exists at 9778bf7e must stay byte-equal.
  - A concentration breach that a golden book now raises is an added entry, and the note names it.
- **E-2** `test/cli/compute.test.ts`:
  - :73 `KEYS` gains `"concentration"` and `"exposure_gaps"` in sorted place;
  - :228 (`cash_excess`) and **:768 (`cap_at_market`, the pin both earlier lists missed)** gain `sector: null, country: null`;
  - :496 gains `sector_max_pct: "100.00", country_max_pct: "100.00", non_base_currency_max_pct: "100.00"`;
  - :509 (the text `limits:`) is not changed.
- **E-3** `test/cli/compute-golden.test.ts` :102, :162, :183 and :195 gain `sector: null, country: null`.
- **E-4** `test/core/compute/figures.test.ts`:
  - :356, :375, :685, :763 and :789 gain `sector: null, country: null`;
  - :582 gains the same three `"100.00"` fields as E-2 :496.
- **E-5** `docs/commands.md` `compute` section (T4).
- That makes 14 pins, 4 golden files and the docs. Any other existing test found failing is not edited: stop and report to the Tech Lead. None is expected, because the books in those tests carry no maps and have no non-base cash share above 100%.

## Scope reach
- Callers:
  - `compute()` has one caller, `computeCommand`;
  - `readInstruments` is unchanged, so `policy/check.ts` is not touched;
  - `computeFigures` is called by `command.ts` and `figures.test.ts`.
- Config: `vitest.config.ts`. Docs: `docs/commands.md`. Exports: none in `src/index.ts`. No code is added.

## Dropped (named, nobody asked)
- Reshaping `readInstruments`.
- Normalising names.
- A pick rule for repeated ids (CAP-128).
- Per-currency breaches, and testing the cash lines against limits.
- A gap-count field.
- `instruments=` in `inputs`.
- Editing `compute-heap.test.ts` or `test/helpers/compute-book.ts`.
- A new `computeCommand` summary.
- A second heavy shape with held mapped instruments.
- A new code or warning.
- Look-through sources (M4).
- Timeouts on existing tests.

## Never-cut floor
- Only owner-confirmed maps count. The master `currency` never stands in.
- Name totals are kept in a `Map`.
- A breach is decided on both sides through `toBasisPoints`, strictly greater.
- Every new share is in the decision 9 domain.
- Under `WEIGHTS_UNAVAILABLE`: `concentration` is `null` and no concentration breach is raised, while `exposure_gaps` and `limits` stay as is.
- Every success has the same key set, in decision 12 order.
- CAP-022's text lines and existing golden lines keep their bytes.
- NFR-15: the maps are cut to held instruments at read time, and the heavy child is never skipped.
- NFR-01: sorted iteration and the named summation order. The 24-run determinism case stays green.
- Every existing test stays unedited except E-1 to E-5.

## Merge order
- **CAP-140** (XS) times out `compute.test.ts:908`, and CAP-023 edits :73, :228, :496 and :768. Either order works; the later one re-declares its line.
- **CAP-024**: its T1 moves `loadPolicy` and `loadPositions` out of `compute/command.ts` into `src/core/compute/inputs.ts`. CAP-023 edits `command.ts` line 9 and lines 81-87.
  - Recommended order: CAP-024 first, because it was planned first and its T1 is a pure move. CAP-023 then merges main forward. It keeps CAP-024's imports from `inputs.ts` and puts `readHeldInstruments` where `readInstruments` stood.
  - If CAP-023 merges first, CAP-024 does the same in reverse. Its "existing `compute` tests unedited" then reads against the post-CAP-023 tests.
  - Neither ticket changes the other's selection read or prices id.
- **CAP-086** touches the `docs/commands.md` doctor hints and the codes table, not the `compute` section. No conflict is expected; the second to merge merges forward.

## Local-run budget
Case A, within the AGENTS.md limits. Every vitest run is `taskset -c 0`. Every full run is `--maxWorkers=1` with the 5400 s kill bound.
- **Single-file runs, each holding the suite lock:**
  - each new test file while red, then green;
  - `compute.test.ts`, `compute-golden.test.ts` and `figures.test.ts` after E-1 to E-4;
  - after `npm run build`: the new heavy file once and `compute-heap.test.ts` once (unedited, to show CAP-022's child still passes), plus the one 1280 MiB headroom child.
- **Full runs: 2, both at the candidate, 0 at the base:** one gate-form run (AGENTS.md "Gate test run", the skip count and the registry check), and `npm test -- --maxWorkers=1` once.
  - After a red full run, fix the failure, run the failing files single-file, then run one more pair. That makes at most 4 full runs. Past that, stop and report to the Tech Lead.
- Lint, typecheck and prettier run once at the end. `npm run build` runs before the heavy files and once at the end.
- **Lock:** `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (`mkdir` plus an EXIT trap). If the lock is taken, stop and report, with no wait loop.
- **Case B (the owner allows no local runs):** the criteria cannot be shown, so the Orchestrator does not dispatch until the owner names a route.

## Where
- Branch `grugops/ticket-to-pr-CAP-023`, cut from local main when the owner starts the ticket. No branch is cut now. Node v26.14.0 (nvm). Worktree `/tmp/capdesk-cap023`, scratch `/tmp/capdesk-cap023-runs`.
- Merge and deploy stay with humans.
