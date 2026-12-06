---
id: 20261201T193903Z-tech-lead-decision-c1c6a798
kind: decision
by: tech-lead
at: 2026-12-01T19:39:03.743Z
verified_by: 
confidence: high
refs:
  - CAP-021
supersedes: 
seal: sha256:5cd0d913435f5b66fce90f5704825559725f28153b1549a8cb542608fdf49d4a
---

Tech Lead re-plan, CAP-021 (`prices set`), subtask cap-tl-batch7, 2026-12-01. Supersedes the plan in note 20261201T134720Z-tech-lead-decision-7dd271de (cap-tl-batch4). Planned against local main df8f6f1 (CAP-011 merged on 4ffe99c) with `git show` only; no suite run. Inputs: the ticket as re-worded by gf-plan88 (note 8d63fd63, 13 criteria, size M); Architect gf-arch81 (note 7a3c4e58, E1-E5) and gf-arch82 (note 40e2310a); owner W1 approval (note 2c547605); ADR-0026 gf-arch81 section; AGENTS.md (Security/NFR findings rule, 1500 s gate bound).

Result: level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10. Rules fired: 6 (sum 8-12), 7 (F3 = 2). Not XL; one PR, 14 files. DoR met: W1 approved, E1-E5 ruled, CAP-007/CAP-010 Done, CAP-011 on local main df8f6f1 (unpushed). Dispatchable now.

## Scores
- F1 = 2. 14 files: src/core/prices/file.ts (new), src/core/prices/set.ts (new), src/core/codes.ts, src/cli/commands.ts, src/cli/main.ts, docs/commands.md; test/core/prices/file.test.ts, test/core/prices/set.test.ts, test/cli/prices-set.test.ts, test/cli/prices-heap.test.ts (new); test/core/codes.test.ts, test/cli/book.test.ts, test/cli/out-of-band-write.test.ts; vitest.config.ts.
- F2 = 1. Design is settled (gf-arch81/82); files and G/W/T named; the whole-command NFR-15 peak is UNKNOWN - verify until criterion 13 runs.
- F3 = 2. Tags: data writes (prices file, ledger, commit); money (closes and FX rates feed valuation); public interface (a command, 2 codes, a CommandSpec hook); test integrity (owner pins in 3 test files and the heavy list).
- F4 = 1. Precedents: setInstruments (Limits, write check, applyChangesOrUnchanged; src/core/instruments/set.ts:525-792), readMaster/readUnknowns fault rows, test/cli/instruments-heap.test.ts child pattern. New: an argv flag-value hook; an additive dated merge.
- F5 = 2. Core, in-process CLI, ledger and git assertions, heavy child process.
- F6 = 2. Code registry + docs table; CLI usage stage 2 (every command passes it); the prices file form and reader reused by CAP-022 and CAP-086.

## Changes since 7dd271de
- master.ts not touched: CAP-011's readMaster (master.ts:85) returns entries with currency. Ticket's "Instrument gains currency" dropped. Step 1 reads the master in its own function and returns only the needed currency, so the master is released before step 5 (NFR-15).
- NEW owner items found at df8f6f1: test/cli/book.test.ts argvFor (:119) and test/cli/out-of-band-write.test.ts:565 pass `--<flag> x`. The step-1 check of --date/--currency (ADR-0026 gf-arch81) makes `x` FLAG_VALUE_INVALID before NOT_A_BOOK, so book.test.ts :175-191, :193-203, :212-235 and out-of-band-write :558-578 would fail for prices set. Both lines must pass valid values.
- W1 counts re-measured at df8f6f1 (src/core/model unchanged since 2f28161; scratch probe, main's model compiled, stringifyBook({closes, fx}) in the ADR-0006 form, parseWork; Node 26; under timeout): rates 201365 = 15303761 bytes / 144177775; 201366 = 15303837 / 144178491 (accepted); 201367 = 144179207 (> PARSE_WORK_MAX 144179200). Closes (4-char ids, value "1") 192840 = 16777101; 192841 = 16777188 (accepted); 192842 = 16777275 (> 16777216). Per entry 76 bytes per rate, 87 per close, 716 work each. Matches gf-arch81.

## Decided here
- Step 1 hook: optional `CommandSpec.checkFlags?(flags): Problem<ErrorCode>[]` (precedent `gated?(flags)`), run by main.ts in usage stage 2 after the FLAG_MISSING loop, same error list; only present, non-empty flags; order date, currency. Messages carry no argv text (ADR-0007 gf-arch22): `--date must be a real calendar date YYYY-MM-DD` (field date), `--currency must be three capital letters` (field currency). docs "Usage checks" stage 2 gains one sentence.
- PRICE_CONFLICT: `file: prices/<date>.yaml`, `field: value`; message `a close is already recorded for this instrument on this date: <recorded>` / `a rate is already recorded for this pair on this date: <recorded>` (recorded = stored string, passed the decimal check); hint `prices set adds prices; a recorded price is not changed in this version`. No "different", no `--correct`.
- Other messages: `value must be greater than 0`; `the pair must be BASE/QUOTE in capital letters, for example USD/EUR`; `the pair's quote must differ from its base`; DECIMAL_INVALID uses the CSV reader texts (copy rows.ts:43-44 ZERO and DECIMAL_COMMA locally; rows.ts is CAP-017's).
- One Limits {maxBytes, parseWorkBudget} as setInstruments: maxBytes is the read bound (criterion 11's <N> = the bound passed) and write check 1; the write-check messages always read 16777216 (VERSION_FILE_MAX_BYTES).
- Criterion 11: the core command called after the scan (fault placed after makeBook()); one row (not YAML) also via run() + recordHandEdit. P4 row: production budget, dense `[[],...]` text from mostEntriesWithin (unknowns.test.ts:311-325 precedent), count/bytes asserted before the run, 120 s timeout. No budget parameter on the read.
- Data `{seq, file}` (seq null on NO_CHANGE); takesAsOf false; not gated; mutates true; positionals 2..2; requiredFlags [date, currency]; no refusalText; registered after instrumentsSetCommand.

## Dev tasks (branch grugops/ticket-to-pr-CAP-021 from local main df8f6f1; red first; owner commit last)
- T1 Registry: red new `it` in codes.test.ts (DECIMAL_INVALID, PRICE_CONFLICT {error,2}, documented once for prices set; the CURRENCY_MISMATCH, INSTRUMENT_UNKNOWN, VALUE_INVALID, NO_CHANGE, FILE_MODIFIED, VERSION_TOO_LARGE cells contain `prices set`); green codes.ts, docs rows (code-unit order), `### prices set ...` section with W1 messages and hint, the usage sentence. VERSION_TOO_LARGE hint line and cell start stay.
- T2 Step 1 (commands.ts, main.ts); test/cli/prices-set.test.ts: criterion 4; `--date 2026-02-30` and `--currency eur` each one FLAG_VALUE_INVALID with field; both 2 errors date then currency; `--date x` and no `--currency` gives [FLAG_MISSING currency, FLAG_VALUE_INVALID date]; at a non-book dir an invalid flag gives FLAG_VALUE_INVALID only.
- T3 src/core/prices/file.ts: schema, readPricesFile(root, date, maxBytes) via readBookFile, decodeUtf8, parseBook, schema (missing = empty), sorted builder; test/core/prices/file.test.ts: key order, sort (byCodeUnit), both lists present, read(build(x)) = x, schema rows of criterion 11 plus a repeated pair.
- T4 src/core/prices/set.ts setPrice(root, asOf, ctx, input, opts: Partial<Limits>) through applyChangesOrUnchanged, group 5 steps 1-7 in the builder; test/core/prices/set.test.ts: step order (unknown instrument + value 0 = 2 errors, currency skipped; a pair never reads the master: a master failing its schema, recorded with recordHandEdit, still lets a pair be written); criteria 9, 10; criterion 11's 7 rows (64-byte size row; mode 000 non-root); criterion 12 with maxBytes = built - 1, parseWorkBudget = count - 1, maxBytes = built (written); other entries byte-equal after an addition.
- T5 CLI pricesSetCommand; test/cli/prices-set.test.ts criteria 1-3, 5-8 via run() --json: exact file bytes, ledger +1, commits +1; -1 and -0 after `--`; every refusal asserts snapshot, ledger count, HEAD unchanged.
- T6 test/cli/prices-heap.test.ts (criterion 13), instruments-heap child pattern (run() from dist, --max-old-space-size=1536, 120 s SIGKILL); fixtures built at test time and recordHandEdit-ed, counts asserted before each run. Case 1: 201365 rates + one new pair (built 15303837 bytes; one more over PARSE_WORK_MAX). Case 2: master of 192841 minimal entries, 192840 closes + one new id (built 16777188; one more over the bound). Assert exit 0 and sha256 of the file equal to the parent-built text (no parse in the parent); record maxRSS and wall time, never assert. A heap abort is an NFR-15 finding for the Architect under the AGENTS.md finding rule (goes back with this ticket), never a test edit. HEAVY_TEST_FILES entry in this commit (owner item O-11).
- T7 Owner commit last (O-1..O-10), unchanged once presented.
- T8 Gate per AGENTS.md (kill bound 1500 s) plus lint, typecheck, build, licences, npm test alone; record heavy-file wall time (instruments-heap 161 s in batch 35).

## Owner items at df8f6f1 (exact text after prettier; probed on scratch copies with the repo's prettier)
- test/core/codes.test.ts
  - O-1 insert after :117 (added lines, listed for completeness):
    `// prices set (CAP-021): DECIMAL_INVALID (ADR-0026 gf-arch13 and gf-arch81 E3) and`
    `// PRICE_CONFLICT (ADR-0011 gf-arch53). Two exit-2 errors; the rest are reused.`
    `const CAP021 = ["DECIMAL_INVALID", "PRICE_CONFLICT"];`
  - O-2 :151 old `...the 6 CAP-010 codes and the 2 CAP-011 codes", () => {` new `...the 6 CAP-010 codes, the 2 CAP-011 codes and the 2 CAP-021 codes", () => {`
  - O-3 :161 old `    expect(keys).toHaveLength(66);` new `    expect(keys).toHaveLength(68);`
  - O-4 insert after :174 (`        ...CAP011,`): `        ...CAP021,`
  - Not moved: :226-240, :272-290 (hint :282, cell start :288), warnings :332-339, exit1 :341. If CAP-017/CAP-020 (DECIMAL_INVALID) or CAP-086 (PRICE_CONFLICT) merges first: 67, one code, title "the CAP-021 code" (all three are in Backlog).
- test/cli/book.test.ts
  - O-5 insert before :115, then a blank line:
    `/** A value the step 1 check of each required flag accepts (CAP-021: --date, --currency). */`
    `const FLAG_VALUE: Record<string, string> = {`
    `  date: "2026-11-27",`
    `  currency: "EUR",`
    `};`
  - O-6 :115 old ``/** argv for a spec: its words, `--<flag> x` per required flag, `x` per required positional. */`` new ``/** argv for a spec: its words, `--<flag> <valid value>` per required flag, `x` per required positional. */``
  - O-7 :119 old ``    ...(spec.requiredFlags ?? []).flatMap((f) => [`--${f}`, "x"]),`` new (4 lines) ``    ...(spec.requiredFlags ?? []).flatMap((f) => [`` / ``      `--${f}`,`` / `      FLAG_VALUE[f] ?? "x",` / `    ]),`
  - O-8 insert after :170: `      ["prices set", true, true],`
  - O-9 insert after :217 (`      "instruments set",`): `      "prices set",`
- test/cli/out-of-band-write.test.ts
  - O-10a insert before :551 (`describe("every registered writer runs step 2a", () => {`): the O-5 block.
  - O-10b :565 old ``        ...(spec.requiredFlags ?? []).flatMap((f) => [`--${f}`, "x"]),`` new (4 lines, 2 deeper than O-7) ``        ...(spec.requiredFlags ?? []).flatMap((f) => [`` / ``          `--${f}`,`` / `          FLAG_VALUE[f] ?? "x",` / `        ]),`
- vitest.config.ts
  - O-11 insert after :12 (`  "test/cli/positions-diff-heap.test.ts",`): `  "test/cli/prices-heap.test.ts",` (owner item per CAP-119 O-1 and CAP-011 O-7).
- The ticket Test notes' list (:147/:157/:158-171, :155-170/:212-217) is at 2f28161; this list supersedes it.

## Dropped, floor
- Dropped: --correct (CAP-045), provider, adopt class (CAP-086), dry run, gating, value length cap, inverting/crossing rates (CAP-022), Instrument.currency, a read parse-budget parameter, a chunked build unless criterion 13 needs it (then Architect).
- Floor: NFR-10 (exit 2, 0 bytes changed on every refusal); NFR-08; W1 (never write a prices file the core's own read refuses); determinism (sorted, strings kept, no clock); NFR-14 (no argv or book text in messages except the checked recorded value); no skip.

## Parallel, merge order
No file overlap with CAP-014 (CAP-014 adds examples/book/* and test/examples/book.test.ts only). Can build in parallel; either merge order; both precede CAP-022. Board: stays Ready for Dev; the Orchestrator dispatches grugops-software-engineer-senior.
