---
id: 20261218T230240Z-tech-lead-decision-56dab4a4
kind: decision
by: tech-lead
at: 2026-12-18T23:02:40.782Z
verified_by: 
confidence: medium
refs:
  - CAP-046
  - ADR-0036
  - ADR-0010
  - ADR-0017
  - ADR-0026
  - NFR-01
  - NFR-10
  - NFR-14
  - NFR-15
  - d264533f
supersedes: 20261218T230232Z-tech-lead-decision-682ea5e5
seal: sha256:0456bacf255265358ec46612cce05cd2a3d5403173b132eaf5ec8617e961566f
---

CAP-046 Tech Lead plan (task cap046-tl, 2026-12-18). Read at local `main` 1017cc9e (src/ and test/ equal to b6189ef4). Inputs: the ticket (BA/PM fold 7374cc86), Architect note 6ca94fea, ADR-0036 decisions 1 to 4, ADR-0007 "One diff function", ADR-0010, ADR-0017, ADR-0026 gf-arch22, ADR-0033, ADR-0034, owner note d264533f item 7. No test was run. Two scratch checks were run: a read-only replay of the T1 selector and a heap probe of the `changes` body (below).

## Go

Dispatch `grugops-software-engineer-senior` on the current local `main`. Nothing open blocks the build. Definition of Ready: PASS.

## Level

Senior. Sum 9. Rules 6 (8 to 12) and 7 (F3 = 2) fired. Size goes from M to L: 22 criteria, 8 product and doc files, 5 new test files, 5 new golden files and 12 edited existing test and fixture files. One PR, so no SPLIT_REQUIRED.

| Factor | Score | Fact |
|---|---|---|
| F1 files | 2 | 30 files, listed below. |
| F2 spec | 0 | Files, changes, texts and cases are named. Three Tech Lead choices are marked for the review; none changes the approach. |
| F3 risk | 2 | Test integrity (existing pins are edited), output escaping of owner text in three new bodies (NFR-14), public interface (3 commands, 1 new `compute` key). |
| F4 novelty | 1 | New mix of known patterns: `unknownsBody`, `findOpenRun`, `diffPositions`, the render-heap children. |
| F5 tests | 2 | Core, CLI and heavy layers, new books and golden files. |
| F6 blast | 2 | `compute`'s `data` is a contract read by the CLI, `render` and agents. `BLOCK_KINDS` drives the command registry and four existing test files. |

## The owner's answer (D-046-1, option A) and Q-046-4

- The inbox counts every unvalued row: `PRICE_NEVER`, `FX_NEVER` and `FIGURE_OUT_OF_RANGE`. Those are all the members of `Reason`, so the count is `unvalued.positions.length + unvalued.cash.length`, with **no reason filter** (it would be dead code). It equals M - N of the coverage. The label stays "Unvalued holdings".
- Written into the ticket: the scope, criterion 13, the waiting paragraph, Readiness.
- ADR-0036 decision 3 still reads "proposed" and the ADR-0010 `inbox` row still has the old sentence. The Architect lands the drafted text before the merge. It does not block the build.
- **Q-046-4** (should `compute` warn when the as-of is before a positions snapshot?) is still open for the owner. **It blocks nothing here.** CAP-046 ships with no warning: the negative age shows in `data.accounts` and in `stale` (criterion 21). A yes later is its own ticket. If the answer were to refuse such an as-of, that ticket would also change criterion 21.

## Dev tasks

**T1 `src/core/compute/figures.ts`, `src/core/compute/command.ts`.**
- `FiguresInput` gains optional `accounts?: readonly AccountEntry[]` (absent means none, as `exposuresOf`; three existing test files build this literal). `ComputeData` gains `accounts: { account: string; as_of: string; age: number; stale: boolean }[]`, placed right after `prices`.
- In `computeFigures`: sort a copy by `account` with `byCodeUnit`; `age = civilDays(as_of, asOf)`; `stale = age > policy.monitoring.stale_positions_days`. No clamp.
- `computeRead` passes `pos.version.accounts`.
- `--json` prints keys in code-unit order (`canonicalJson`), so `accounts` is the first key of `data` there. "Right after `prices`" (criterion 18) is asserted on the `computeFigures` object, not on the JSON bytes.

**T2 `src/cli/commands.ts`, `computeText`.** After the rate lines, one line per entry: `account: <quoteValue(account)>, as of: <date>, age: <n>, stale: yes|no`.

**T3 `src/core/run/manifest.ts`.** Beside `findOpenRun`:
`findStatusBase(root, names): { ok: true; base: string | null } | Refusal`. Walk `runIds(names)` from the highest down, only ids ending in `-status`, through `readManifest`. `RUN_NOT_FOUND`: next. Any other fault: return it. `finished`: return `positions`. Otherwise next. None left: `null`. No cap.

**T4 `src/core/render/blocks.ts`.**
- Append `changes`, `stale`, `inbox` to `BLOCK_KINDS` (the ADR-0010 table order). `ValuationKind` excludes them and `unknowns`. `kindWarnings` needs no change: it already drops both `compute` warnings for other kinds.
- `changesBody(base: string | null, diff: VersionDiff | null)`, `staleBody(d: ComputeData)`, `inboxBody(openUnknowns: number, unvalued: number)`. Pure, every book string through `mdInline`, built with the existing `table` and `join`.

**T5 `src/core/render/changes.ts` (new).** `renderChanges(root, asOf, since: string | undefined)`. Order:
1. `readHeads`; no positions head is `POSITIONS_HEAD_NONE` alone.
2. The base. `since` undefined: `listRuns`, then `findStatusBase`. `none`: null. Otherwise `checkRef` then `resolveRef` on `positions` with field `since`, the same two calls as `positions diff`.
3. Version files, base first, then head. The head is always read and parsed, also when the base is null or the head. A base equal to the head is parsed once. The first fault is the only error.
4. `diffVersions(base, head, ids)` only when the two ids differ.
- `data` on a `REF_*` or `FILE_*` fault from `--since`: `{refs: {since: <arg>}}`, plus `candidates: {since: [ids]}` on `REF_AMBIGUOUS`, the shape of `positions diff`. Other faults: what the reader returns (`data.missing`).
- A base named by a manifest is read with `loadPositions` unchanged, so a missing one is `FILE_MISSING`, `field: positions`, `data.missing.positions` = the base id. That is the manifest's own key. It also keeps `versions.ts` unedited, which keeps two calibration files out of T1.
- Memory: build the body in an inner function that returns only the string and the ids, so both versions and the diff are unreachable before `blockOf` and the JSON.

**T6 `src/core/render/command.ts`.** `render(root, asOf, kind, since?)` sends `changes` to `renderChanges`. `stale`: `computeRead(root, asOf, false)`, refs `policy`, `positions`, `prices`. `inbox`: the same read reduced to refs, count and warnings in an inner function, so `ComputeData` is dropped, **then** `readUnknowns`; refs add `unknowns` = `sha256Canonical(list)`. `compute`'s reads come first, so a fresh book gives the two head codes.

**T7 `src/cli/commands.ts`, `renderCommands`.** `options` is `{since: {type: "string"}}` for `changes` and `{}` for the rest; pass `args.flags.since`. No `checkFlags`, no `refusalText` (as `positions diff`). An empty value is already `FLAG_VALUE_INVALID`; `--since` on another kind is already refused as an unknown flag.

**T8 `docs/commands.md`.** The `compute` section (key and text line); the `render` section (10 kinds, `--since`, refs, read order, the three bodies, the damaged-manifest remedy); the code table rows `FILE_MISSING`, `FILE_MODIFIED` (`runs`, `runs/<id>/manifest.yaml`, `unknowns.yaml`), `REF_MALFORMED`, `REF_NOT_FOUND`, `REF_AMBIGUOUS` (drop "later").

## Body texts (the golden files pin them)

`changes`:
- no base: `No earlier status pack; nothing to compare.`
- base is the head: `No change since <id16>.`
- ids differ, no position or cash row differs: `No position or cash change since <id16>.`
- otherwise `Changes since <id16>:`, then `| Change | Account | Instrument | Quantity | Cost basis | Currency |`, then `| Change | Account | Currency | Amount |`. An empty table is left out. Rows in the diff's order: `added`, `removed`, `changed`. In a `changed` row, a field that differs reads `<from> -> <to>`, as `positions diff` prints it. No deltas.

`stale`, three tables, an empty one left out:
- `| Instrument | Close date | Age (days) | Status |`: closes and missing instruments merged, sorted by id.
- `| Rate | Rate date | Age (days) | Status |`: `<currency>/<base currency>`, sorted by currency, each missing currency once.
- `| Account | Positions as of | Age (days) | Status |`: in `data.accounts` order.
- A missing row shows `none` for date and age. No row at all: `No holding, rate or account to check.`

`inbox`: `| Inbox | Count |` with the rows `Open unknowns` and `Unvalued holdings`, always both.

## Tests (Given/When/Then)

**New `test/core/compute/accounts.test.ts`:** given accounts 45 and 46 days old with the default 45, then `stale` is false and true; given ids out of order, then sorted by code unit; given an `as_of` after the as-of, then a negative age and `stale` false; given no accounts, then `[]`; given V = 0 (`WEIGHTS_UNAVAILABLE`), then the key is present; the key follows `prices` in the object (18, 21).

**New `test/core/run/status-base.test.ts`:** given criterion 20's runs, then the base is P1; `positions: null` gives null; no runs gives null; `update` and `setup` manifests are never opened (damage one, no fault); a damaged `-status` manifest above the finished one is returned as its one `FILE_MODIFIED`; a damaged one below it is not reached. Record, never assert, the wall time with 100 abandoned status runs above one finished run, planted in one `testWrite`.

**New `test/core/render/status-blocks.test.ts`:** each text above byte for byte; a currency missing for two rows shows once; an instrument held in two accounts with no price shows once; a hostile account id (pipe, LF, U+202E) in all three kinds passes `assertSafeBody`.

**New `test/cli/render-status.test.ts` (stale, inbox):**
- 3, 4, 5, 6, 7, 12, 13, 14, 15, 19 and 21 as written. Rows are compared with `compute --json` on the same book.
- D-046-1: given the CAP-030 criterion 11 book (A valued; B never priced; C no rate; D a close of 1e22; EUR cash; USD cash with no rate), when `render inbox` runs, then Unvalued holdings is 4 and `render coverage` reads "valued 2 of 6".
- Golden `stale-mixed.golden.md`: ok, stale and missing closes and rates, and a stale account.
- 14 for inbox: a damaged `unknowns.yaml` gives 1 `FILE_MODIFIED`; with the position head damaged too, only the head's fault.

**New `test/cli/render-changes.test.ts`:**
- 1, 9, 10, 11, 12, 14, 15 and 20 as written. Runs are made with `run start`, `run finish` and `run abandon`. The failed run uses `store` and `verdictOn(..., "FAIL")` from `test/helpers/cap025.ts`, then `run finish`, so `artifact submit` is not needed.
- **The damaged byte must break the schema** (for example one letter of the `status` value). `readManifest` checks form, not a hash: a byte change that still parses gives only the scan's `OUT_OF_BAND_PENDING` warning.
- A diff book with each of added, removed and changed, for positions and cash: golden `changes-diff.golden.md`, plus one `assertDeterministic` run on it (17).
- Same rows with a later account date: `No position or cash change since`.
- `--since` with the full id, the id16 and the head's id; a damaged base; a manifest base whose file is gone; an unlistable `runs/` (1 `FILE_MODIFIED`, `file: runs`); `--since none` on the damaged-manifest book exits 0; no positions head with a malformed `--since` gives `POSITIONS_HEAD_NONE`.
- Every refusal compares file hashes and the ledger before and after (NFR-10).

**Existing loops over `BLOCK_KINDS` cover the new kinds with no new test:** `render-golden.test.ts` (2, 8, 17; needs `changes`, `stale` and `inbox.golden.md` on the example book), `cap166-blocks-qe.test.ts`, and the hostile, pure-read and as-of cases of `cap030-qe.test.ts`.

**Heavy, in `test/cli/render-heap.test.ts` (16, 22).** No new heavy file: that would edit `HEAVY_TEST_FILES` in `vitest.config.ts`, an owner stop.
- In (a) and (b), after the existing asserts: `render stale --json` and `render inbox --json` on the same book. In (a), first put `unknowns.yaml` at its bound (case (c)'s builder, moved to file scope), so `inbox` reads every file at its bound.
- New (e): the two versions of `positions-diff-heap.test.ts` (builder copied) and one finished status manifest of 16777216 bytes naming the base, checked with `checkManifestWrite(..., MANIFEST_FULL)` and one byte over. Then `render changes --since <base> --json`, `render changes --json` with no `--since`, and one text-mode run. Each child exits 0. maxRSS and wall time are recorded, never asserted. An abort is an NFR-15 finding, never a test edit.

## E-lines (existing tests; QE/E2E approves each in a note, note 2e23f8ee)

Declared by ADR-0036:
- E-046-1 `test/cli/compute.test.ts:73`: `KEYS` gains `accounts`.
- E-046-2 `test/fixtures/compute/{example,cash-sleeve,no-cash-sleeve,concentration}.golden.json`: the `accounts` key only.
- E-046-3 `test/fixtures/compute/{example,concentration}.golden.txt`: new account lines only.

**New, not on the ticket's earlier list:**
- E-046-4 `test/core/render/blocks.test.ts`: `data()` gains `accounts: []` (typecheck); `bodyFor` (:166) handles the three kinds; the kind list and its title (:174) go from 7 to 10; the grammar case (:194) uses each new kind's own refs.
- E-046-5 `test/cli/cap030-qe.test.ts:39`: `VALUATION` also leaves out the three kinds, so it stays the same six. Title :427 "all 7 kinds" becomes "every kind".
- E-046-6 `test/cli/book.test.ts:197`: three rows `["render changes"|"render stale"|"render inbox", true, false]` after `render unknowns`.
- E-046-7 `test/core/context/cap166-section-check.test.ts:172`: the golden count goes from 7 to 12, and the title follows. The folder is read whole, so the 5 new files are checked too.
- E-046-8 `test/cli/render-heap.test.ts`: the added runs, the moved builder and the header.

Each keeps its exact list or count and loosens nothing. `test/core/codes.test.ts` does not move: no new code. `out-of-band-read.test.ts` grows from 14 to 17 read commands inside its declared 30 s and 25 s, so no edit is expected. If any other existing test fails, stop: it is a new E-line.

## Heap probe (NFR-15)

Scratch script on the batch 53 `dist` (same src), one core, two versions of 258835 cash rows (15272191 bytes each) with no row in common, then the same with every row changed: parse both, diff, body, block, then JSON or text output. All four runs complete at 1536 MiB. The no-row-in-common JSON run also completes at 1360 and 1230 MiB, and so does parsing the two versions alone; all four runs abort at 1100. So the peak looks like the parse that `positions diff` already has, and the plain `table` code is enough. The probe did not include the CLI, the scan or the manifest walk; case (e) is the proof.

## T1 estimate

About 1750 to 1900 s on one core (`UNKNOWN - verify`), over the 1200 s target. Basis: the CAP-026 T1 record's per-file sum of 1780 s, less the two calibration files it ran (191 s), plus about 130 to 190 s of heavy runs and 25 to 40 s of light tests. The selector replay on the planned paths leaves out all 5 calibration files; with `versions.ts` edited it would run two of them. CAP-160 changes the selector, so replay it after that lands. T1 and the heavy file need the suite lock.

## Collisions

- **CAP-041** (branch at 433c2282, in review): `src/cli/commands.ts` (its spec and the end of `DEFAULT_COMMANDS`), `test/cli/book.test.ts` (its row at the end of the same table), `docs/commands.md`. Different hunks. Its code pin (83 to 88) does not concern this ticket. The second to land rebases and re-checks the registry table.
- **CAP-031** (moved to Ready today, not planned): it needs `computeRead` to take given version ids and re-renders every kind, so it touches `compute/command.ts`, `render/command.ts`, `blocks.ts` and the registry table. **Land CAP-046 first**, then plan CAP-031 against 10 kinds: `changes` re-renders from `base=` and `positions=`, never from the default walk. CAP-031 still speaks of 7 kinds in criteria 10 and 16. If CAP-031 landed first, its `verify` would not know these three.
- CAP-160: only the selector. CAP-152: other heap files. CAP-164 may reuse case (e).

## Tech Lead choices to confirm at review (none blocks)

1. `changes` shows position and cash rows only, as ADR-0010 and the scope say. The shared diff also has account dates (ADR-0007). They are in `stale`, and the fixed line "No position or cash change" keeps the body true when only a date moved.
2. `BLOCK_KINDS` grows to 10 instead of a second list. It costs E-046-4 and E-046-5 and gives the new kinds the existing golden, determinism, hostile-text and pure-read loops.
3. `data.missing.positions` for a manifest's missing base (T5).

## Dropped

The stale thresholds in the `stale` body; account changes in `changes`; a reason filter; a cap on the walk; a warning for an early as-of (Q-046-4); a candidates list in text mode; computed deltas; a new heavy file; a shared helper for the third `POSITIONS_HEAD_NONE` literal.

## Floor

No second read of a head and no second age function; every book string through `mdInline`; messages hold no argv text; every refusal exits 2 and leaves the book unchanged; a damaged status manifest refuses and is never skipped; no clock read; `verify`-relevant refs equal `compute`'s `data.inputs`; synthetic data only.

## Follow-ups for the Orchestrator

1. Architect: accept ADR-0036 decision 3 and replace the ADR-0010 `inbox` sentence with the drafted one, before this merges.
2. Owner list: Q-046-4 stays on it.
3. CAP-031's planner: the order and the 10 kinds, above.
