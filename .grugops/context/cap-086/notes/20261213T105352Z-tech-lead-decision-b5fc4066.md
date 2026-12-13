---
id: 20261213T105352Z-tech-lead-decision-b5fc4066
kind: decision
by: tech-lead
at: 2026-12-13T10:53:52.873Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - EPIC-001
  - FEAT-001
  - FEAT-004
  - NFR-10
  - NFR-14
  - ADR-0011
  - ADR-0026
  - ADR-0006
  - ADR-0017
  - ADR-0024
  - CAP-023
  - CAP-024
  - CAP-089
  - CAP-045
  - CAP-097
  - CAP-105
  - 20261213T130000Z-orchestrator-decision-dd0b3d9e
  - 20261213T104140Z-architect-design-decision-e56dfb40
  - 20261213T102916Z-ba-pm-decision-920cbac1
  - 20261213T102929Z-ba-pm-observation-fb639246
  - 20261213T105220Z-tech-lead-observation-2009e81e
  - memory-bank/plans/tickets/CAP-086.md
supersedes: 
seal: sha256:448eab4d66b68e327fa438176eed4c2b2b845bac8994bcdcd6a56db3e705cac9
---

# Tech Lead: CAP-086 scored and planned: senior, sum 10, L, one PR; Ready to Ready for Dev. D-086-1 goes to the Architect before dispatch (task cap-086-tl)

Planned against local main c40002d3 (2026-12-13), on top of:
- ADR-0011 gf-arch52, gf-arch53, gf-arch58, gf-arch67, gf-arch81 and cap-086-arch (Architect e56dfb40);
- the BA/PM fold (920cbac1, observation fb639246);
- Orchestrator routing dd0b3d9e.

Nothing was run. Base facts and line numbers: observation 2009e81e.

## Score (rubric order)
- **F1 = 2.** 19 files: 5 src (1 new), 1 docs, 4 new test files, 8 edited test files and 1 golden (lists under Tasks).
- **F2 = 1.** ADR-0011 fixes the stages, codes, rows and bound. Files, changes and Given/When/Then are named below. One reading is open for the Architect (D-086-1), and the tasks are written for both answers. It is a pre-dispatch item, not design of the approach.
- **F3 = 2.** Tags:
  - data writes: adopt records a prices file in the ledger and commits it;
  - public interface: the adopt refusals and the doctor hints, in `--json` and docs;
  - security: untrusted file input under NFR-14, a fail-closed baseline, and a git read of HEAD;
  - test integrity: 10 declared existing-test edits, one of them a golden; owner sign-off, `checkpoints.test_integrity: block`.
- **F4 = 1.** A new mix of known patterns. Precedents:
  - `policy/schema.ts` `Walk` and `instruments/set.ts` `checkEntry` (the S3 field walk);
  - `git.ts` `headLedger` (a bounded blob read through `gitRead`);
  - adopt rule 6 (a bounded book read inside the path check);
  - `prices/set.ts` (byte comparison of a re-set);
  - `test/cli/doctor-seam-timeout.test.ts` (the git timeout seam).
  - No new dependency.
- **F5 = 2.** Cross-layer: core unit, CLI through `run()`, a `node:child_process` seam file, real-git fixtures and a golden edit.
- **F6 = 2.** Shared contracts:
  - the doctor hints, which every command shows (doctor errors, write refusals, read warnings; docs and the cap129 golden);
  - the adopt result contract;
  - `checkAdoptPaths` gains an optional parameter (6 test calls, 1 src caller).

**Sum 10. Level senior. Adapter `grugops-software-engineer-senior`.** Rules fired: 6 (sum 8-12) and 7 (F3 = 2). Rule 1 did not fire: the size is L, not XL, and one PR holds it. The code is one class in one module plus four small edits, so a split would leave a half-built class. The size goes M to L under BA/PM's grant (ticket, Size section): 19 files and the seven stages.

## Pre-dispatch item for the Architect (the Orchestrator routes it)
**D-086-1. Stage 5 on a hand-edited master that still parses.**
- The gap. Adopt skips the step 2a refusal. So when the owner has edited `instruments.yaml` by hand (the scan finds FILE_MODIFIED there) and it still parses, `readMaster` returns that unrecorded master. Read literally, gf-arch53 stage 5 then checks the prices file against it. Adopt could then record a close for an instrument, or in a currency, that only the hand edit holds. `prices set` could never have written that close, because step 2a refuses every write while the finding is pending. That breaks the gf-arch53 principle ("adoptable when `prices set` could have written each of its entries"). After the owner restores the master, the adopted file breaks the ADR-0017 gf-arch8 currency premise.
- Option A (recommended; fail-closed: it refuses more and accepts nothing new):
  - A pending FILE_MODIFIED or FILE_MISSING finding at `instruments.yaml` is the master fault. The one master error is that finding (code, message, file, hint, without `blocking`/`raw`), listed once and sorted by `file`.
  - This runs before `readMaster`. When there is no finding, `readMaster`'s own faults apply.
  - Criterion 11 (f) still holds: it pins only the code and the file.
  - BA/PM adds criterion 11 (g): **Given** a ledgered `instruments.yaml` edited by hand to add an instrument `NEW` (valid YAML) and an untracked `prices/2026-11-28.yaml` with one close for `NEW`, **when** it is adopted, **then** it exits 2 with exactly 1 error, FILE_MODIFIED, `file: instruments.yaml`, no error names the prices path, and the book is byte-identical.
- Option B: as written, `readMaster` only.
- T2 below carries both branches; under A it is about 5 lines and 1 test.
- The Orchestrator may dispatch before the answer only if the answer comes before the PR leaves In Development.

## Plan choices (not design; BA/PM or the Architect may overrule)
- P-1. **Where the new texts live.** The class not-regular row, the class too-large row (its `<N>` is the bound passed in), the fail-closed row, the PRICE_CONFLICT text and the class-fault hint go in a new exported const in `src/core/book/adopt-prices.ts`, not in `ADOPT_ROWS`. So `ADOPT_ROWS` stays at 12 and **C-1 to C-4 do not apply**. The too-large row is a function of `n`, because its text depends on the parameter. CAP-089 imports the two class rows from there.
- P-2. **Unusable recorded bytes.** HEAD's blob can match the ledger yet fail stage 3 or 4 (for example a file adopted under other rules). Its entries then count as not available, and the path gets the fail-closed row. Never PRICE_CONFLICT, never accepted.
- P-3. **How the inputs reach the check.**
  - `checkAdoptPaths(root, paths, findings, configBytes, inputs: Partial<AdoptInputs> = {})`, with `AdoptInputs = { recorded: ReadonlyMap<string, string>; maxBytes: number }`:
    - `recorded` is each ledgered path's bare-hex sha256, from the intact chain's replay. The default is an empty map, so stage 6 fails closed.
    - `maxBytes` defaults to `VERSION_FILE_MAX_BYTES` and is never a second literal.
  - The parameter is optional, so **C-5 does not apply**.
  - The master read and the HEAD read stay inside the check: `readMaster`, run lazily at most once per command, and a new bounded `headBlobWithin`. No reader is injected. Seams use `vi.mock("node:child_process")` as in doctor-seam-timeout.
  - `adoptPaths(root, ctx, paths, limits: { maxBytes?: number } = {})`, for tests only, like `setPrice`'s `opts`. `src/cli/commands.ts` does not change.
- P-4. **Messages.** All are fixed ASCII, with no file byte (proposed under ADR-0011 gf-arch53 "Text"). Every class fault from stage 3 to 5 has the hint `correct the file, or restore it from git and add prices with capdesk prices set; then run the command again` (HC).
  - Stage 3, YAML_MALFORMED (`line` only when `parseBook` gives one; no parser reason appended): `the prices file is not valid UTF-8`; `the prices file needs more parse work than the limit allows` (no `line`); `the prices file is not valid YAML`. These are the CAP-021 reading-table strings.
  - Stage 4:
    - root not a map, the empty file included: VALUE_INVALID, no `field`, `the prices file is not a YAML map`;
    - a required key absent, `null` or `""`: VALUE_MISSING, `a required value is missing or empty`;
    - `closes` or `fx` not a list: `the value must be a list`;
    - an entry not a map: `the value must be a map`;
    - `instrument` not a string: `the value must be a string`;
    - `instrument` not matching the pattern: `the value must be an instrument id: a capital or a digit, then capitals, digits, '.', '_' or '-'`;
    - `close` or `rate`, not a string or not a positive decimal: `the value must be a decimal string greater than 0, in quotes`;
    - `currency`, `base` or `quote`: `the value must be an ISO 4217 code, three capitals`;
    - `quote` equal to `base` (at `fx[i].quote`): `the quote must differ from the base`;
    - `source`: `the value must be manual`;
    - a repeated instrument (at `closes[i].instrument`): `the instrument already has a close earlier in this file`;
    - a repeated pair (at `fx[i]`): `the pair already has a rate earlier in this file`;
    - an unknown key: `unknown key; allowed keys: <list>`, or `unknown key (key cut to 64 code points); allowed keys: <list>`, with `field` `<at>.<cutKey>` (the bare cut key at the root).
  - Stage 5:
    - INSTRUMENT_UNKNOWN: `the instrument is not in instruments.yaml`, the text `prices set` uses;
    - CURRENCY_MISMATCH: `the currency is not the instrument's currency in the master`.
  - Rows and PRICE_CONFLICT: exactly as ADR-0011 and criteria 1, 5, 9 and 11 give them. The interim message becomes `adopting mapping files is not supported in this version`.
- P-5. **The S3 order inside stage 4** (the path's error is the first fault):
  - Root keys: `closes`, then `fx`, then unknown keys in input order.
  - Indices ascending.
  - A close: not-a-map, then `instrument` (the repeat check sits here), `close`, `currency`, `source`, then unknown keys in input order.
  - A rate: not-a-map, then the repeated pair at `fx[i]` (only when `base` and `quote` are both valid and differ: a path comes before the paths it prefixes), then `base`, `quote` (format, then equal to base), `rate`, `source`, then unknown keys.

## Tasks
Every new test is seen red first. Prefer `it.each` with one book per case. A test that builds more than one book, or makes more than 3 writes, declares a literal timeout (CAP-112 rule, 10 to 60 s). Fixtures are built through the core: `makeBook`, the CAP-011 instruments writer helpers, `setPrice` for ledgered prices files, and `testWrite`. The hosted CI run on every OS leg is the proof.

**T1. Bounded HEAD blob read: `src/core/book/git.ts`.**
- Add `headBlobWithin(root, rel, maxBytes): HeadBlob | { state: "too-large" }`:
  - `headRecord`;
  - `cat-file -s <id>` through `gitRead`, then `parseBlobSize`;
  - a size over `maxBytes` gives "too-large", and no `cat-file blob` runs;
  - otherwise `cat-file blob <id>` with `maxBuffer` `size + 1`.
  - Any failed or timed-out read is "failed". It never throws.
- `headBlob` and its doctor caller do not change.
- G/W/T (in `test/core/book/adopt-prices.test.ts`), each **given** a committed 100-byte file:
  - maxBytes 100 gives "blob" with equal bytes;
  - maxBytes 99 gives "too-large";
  - a path not in HEAD gives "absent";
  - an unborn HEAD (an `init` with no commit) gives "failed";
  - a directory at the path gives "other".

**T2. The prices class: `src/core/book/adopt-prices.ts` (new).**
- The texts of P-1 and P-4.
- `checkPricesPath(p, modified, ctx)` returns `{ok: true, bytes}`, `{ok: false, error}` or `{ok: false, master: error}`. The stages, in this order:
  1. **Filename date.** `isIsoDate` on the date part. A fault is the other row (`ADOPT_ROWS.other`), and nothing is read.
  2. **Read.** `readBookFile(root, p, maxBytes)`. Missing, not-regular or unreadable is the class not-regular row, with ` (<errno>)` when `errno` is set. Too large is the class too-large row with `n = maxBytes`.
  3. **Decode and parse.** `decodeUtf8`, then `parseBook`: the P-4 stage 3 texts.
  4. **Shape.** The P-4 and P-5 walk, with `cutKey` imported from `policy/schema.ts`. Values come from `prices/file.ts` (`INSTRUMENT_ID`, `CURRENCY`, `isPositiveDecimal`). Only plain closes and rates are kept.
  5. **The master.** A lazy lookup, read at most once per command, keeping only a `Map<id, currency>` (NFR-15). Under D-086-1 option A, the first step is a pending finding at `instruments.yaml`, built as a plain problem. Do not import `stripFinding` as a value: scan.ts imports adopt.ts, and that makes a cycle. Then `readMaster`. A fault returns `{master}`. Otherwise each close in document order gives INSTRUMENT_UNKNOWN at `closes[i].instrument`, then CURRENCY_MISMATCH at `closes[i].currency`.
  6. **Recorded entries** (`modified` only). Each of these gives the fail-closed row:
     - `recorded.get(p)` is undefined;
     - `headBlobWithin` is not "blob";
     - `bareSha256(blob)` differs from the recorded hash;
     - the blob fails stage 3 or 4 (P-2).
  7. **Additions only.** Each recorded close (by instrument) needs a close on disk with `close`, `currency` and `source` `===`. Each recorded rate (by `base`/`quote`) needs `rate` and `source` `===`. Otherwise PRICE_CONFLICT, with `file` and no `line` or `field`.
- The bytes accepted are the stage 2 bytes.
- G/W/T (`test/core/book/adopt-prices.test.ts`, through `checkAdoptPaths` on real books, small `maxBytes` where named):
  - **Given** `prices/2026-02-30.yaml` and `prices/9999-99-99.yaml`, **then** the other row, and the file is not opened (a FIFO at that name does not hang).
  - **Given** a FIFO; a directory; a file of `maxBytes + 1` bytes; a 0000-mode file (skip under root, as the existing EACCES tests do), **then** respectively: not-regular; not-regular; too-large with `<N>` = `maxBytes`; not-regular ` (EACCES)`.
  - **Given** a non-UTF-8 file, `closes: [`, and a file over the parse-work budget, **then** YAML_MALFORMED with the three stage 3 texts, `line` only on the second.
  - **Given** one file per P-4 stage 4 row, **then** that code, `field` and text. Among them: `closes: []` alone gives VALUE_MISSING `fx`; `close: 101.25` unquoted gives VALUE_INVALID `closes[0].close`; a 70-code-point unknown key gives the cut text.
  - **Given** two faults in one file (`closes[1].instrument` repeated and `closes[1].close: "0"`; a root unknown key before `closes`; `fx[1]` repeated with a bad `rate`), **then** the first in P-5 order only: `closes[1].instrument`; `closes`-first; `fx[1]`.
  - **Given** two valid prices paths and a master that does not parse, **then** 1 error, `file: instruments.yaml`, sorted among the others by `file`. With `instruments.yaml` also in `paths`, only its own row (master row) is listed.
  - **Given** a modified path with an empty `recorded`, **then** the fail-closed row.
  - **Given** a modified path whose HEAD blob has the ledgered hash but is not valid YAML (written with real git), **then** the fail-closed row (P-2).
  - **Given** a recorded `fx` rate changed on disk, **then** PRICE_CONFLICT. **Given** a rate added and every recorded entry unchanged, **then** accepted, with the bytes equal to the disk bytes.
  - Under D-086-1 A: **given** the criterion 11 (g) book, **then** exactly the instruments.yaml finding as the one error.

**T3. The path check: `src/core/book/adopt.ts`.**
- Rule 4 splits. `mappings` keeps `ADOPT_ROWS.interim`, with the message changed. `prices` calls `checkPricesPath(p, codes.includes("FILE_MODIFIED"), ctx)`.
- The optional `inputs` parameter of P-3.
- A master fault is kept once. It is added after the loop unless `instruments.yaml` is among the unique paths.
- The errors are then sorted by `file` with `byCodeUnit`. The sort is stable, and every error has `file`.
- The header comment changes: prices paths are read at stage 2, and HEAD is read at stage 6.
- G/W/T: E-1 and E-2 below, plus the T2 cases, which run through this function.

**T4. The writer: `src/core/book/writer.ts`.**
- `Locked` gains `recorded`. In adopt mode only, it is built from `outOfBandScan(root).chain` with `replay`, keeping the `op: "write"` paths and their sha256. The map is empty when the chain is null, which cannot reach the step.
- `adoptPaths` gains `limits`, and passes `{recorded, maxBytes}` to `checkAdoptPaths`.
- Nothing else in the writer changes.
- G/W/T: covered by T7 criteria 1, 3 and 5.

**T5. Doctor hints: `src/core/book/scan.ts`.**
- `untrackedHint`: the `prices` class also returns `UNTRACKED_ADOPT_HINT`.
- `modifiedHint`: `prices` also returns `MODIFIED_ADOPT_HINT`.
- No new constant.
- G/W/T: criterion 12 in T7, plus E-4 to E-10.

**T6. Docs: `docs/commands.md`.**
- Doctor list, `FILE_MODIFIED` line (:136): add `prices/<YYYY-MM-DD>.yaml` to the G2 paths, after `.capdesk/config.yaml` and before T7. G2 must stay before the config path.
- Doctor list, T2 line (:140): add `prices/<YYYY-MM-DD>.yaml` beside `strategy.md`, and keep `strategy.md` on that line.
- Adopt section:
  - The interim row covers `imports/mappings/<name>.yaml` only, with the new message.
  - New rows: class not regular, class too large (`16777216`), and the fail-closed row.
  - A prices-class paragraph: the seven stages, the codes with `field`/`line`, HC, PRICE_CONFLICT with its text, and the master fault (`file: instruments.yaml`, once).
  - The sentence at :172 ("each with `file` set to the path and no `line` or `field`") is narrowed to the `NOT_ADOPTABLE` and `NOTHING_TO_ADOPT` rows.
  - "Accepted:" keeps its guarded prefix and adds the prices class.
- Codes table: add `ledger adopt` to the commands cells of rows :351, :372, :385, :402, :403 and :408. Keep each cell inside its padding.
- G/W/T:
  - cap097-docs, cap105-hints criterion 8, cap009-qe :321-340 and codes.test.ts pass unedited.
  - The new docs test in T7 finds each P-1 row and the PRICE_CONFLICT message and hint in the adopt section, and `ledger adopt` in the six cells.

**T7. New CLI tests.**
- `test/cli/cap086-adopt-prices.test.ts`:
  - Criteria 1, 2, 3 and 4. Criterion 3 also checks the approval item hex, `run: null`, 1 commit and `doctor` exit 0. The QE extra: a `prices set` for another instrument on that date then exits 0.
  - Criterion 5 (a), (b) and (c). Criterion 5 (d) goes through `adoptPaths` with `limits.maxBytes`. **Fixture note:** one bound covers both the disk file and the blob. Write the disk file in compact flow style, so it is shorter than HEAD's `stringifyBook` blob even with the added close. Assert size(disk) <= N < size(blob) before the run.
  - Criteria 7, 9 and 11 (a) to (f). Criterion 11 (b) goes through `adoptPaths` with `limits.maxBytes`.
  - Criteria 13 (a) to (c).
  - Criterion 14, over every refusal above: `file` and the ASCII regex. **Marker note:** put the marker in a value or a YAML comment, never in a key name, because ADR-0011 lets a cut key appear in `field`.
  - Every refusal checks that the book is byte-identical (`snapshot`).
- `test/cli/cap086-hints.test.ts`: criterion 12, every bullet (doctor, a guarded write's `errors[]`, `prices/notes.yaml` T1 and T4, mappings T1 and T4), and the T6 docs checks.
- `test/cli/cap086-seam-timeout.test.ts`: the `vi.mock("node:child_process")` pattern of doctor-seam-timeout.
  - **Given** the criterion 3 edit, the blob id taken with `git rev-parse HEAD:prices/2026-11-27.yaml` before arming, and a timeout injected on the `cat-file` call ending in that id, **then** the criterion 5 row, and the book is byte-identical.
  - A second case times out `ls-tree … -- prices/2026-11-27.yaml`.

**T8. Existing-test edits. The owner signs "CAP-086 E-1..E-10" by name before merge.** Each edit is a declared integrity edit naming CAP-086. No C item applies (P-1, P-3).
- E-1 `test/core/book/adopt.test.ts` :95-98: the interim message becomes `adopting mapping files is not supported in this version`.
- E-2 `test/core/book/adopt.test.ts` :129-139:
  - `imports/mappings/broker-a.yaml` keeps the interim row;
  - `prices/9999-99-99.yaml` gets `ADOPT_ROWS.other`;
  - `prices/2026-11-27.yaml`, never written, gets the class not-regular row with no errno (`readBookFile` gives none for a missing file);
  - the title and the loop change.
- E-3 `test/cli/ledger-adopt.test.ts`:
  - :79-80 (`ROW.interim` text);
  - :252-271, CAP-009 criterion 3: the prices path asserts this ticket's outcome. Its `closes: []` content now gives VALUE_MISSING `fx`, or the case moves to criterion 9's book. The mapping path asserts the narrowed message.
- E-4 `test/cli/cap097-hints.test.ts`:
  - :64-67 (`ROW.interim` text);
  - :100: the prices row leaves the T1 table;
  - :138: the edited prices row expects G2.
- E-5 `test/core/book/cap097-adopt-untracked.test.ts` :242 (T1 to T2) and :266 (T4 to the config's constant). Line :267 stays.
- E-6 `test/cli/cap097-qe.test.ts`:
  - :105 leaves the T1 list and becomes an `adoptable: true` T2 case with an fx-only valid file. That file needs no master entry, for example `closes: []` and one USD/EUR rate with `source: manual`.
  - :140-149 become `adoptable: true` with G2: a valid seed through `setPrice`, then one added rate.
- E-7 `test/cli/cap105-hints.test.ts` :160 (T4 to G2).
- E-8 `test/cli/doctor-unsearchable.test.ts` :126 (`MODIFIED_HINT` to G2, a new local const).
- E-9 `test/cli/positions-diff.test.ts` :759: a second helper with T2, so the shared `untracked` helper (:95-100) stays.
- E-10 `test/fixtures/cap129/scan-parity.golden.json`: replace the 21 T4 occurrences at `prices/2026-10-26.yaml` with G2 by a string edit, not a regeneration. Then check: 0 T4 left there, and 6 FILE_MISSING hints unchanged.

## Local runs (case A, the AGENTS.md limits)
- Single-file runs: each new and edited file. Also, once each after T5 and T6: cap009-qe, cap097-docs, cap105-qe, codes.test.ts, cap129-scan-parity, doctor.test.ts and out-of-band-write.
- **2 full runs at the candidate, 0 at the base** (the gate form, and `npm test -- --maxWorkers=1`). At most one more pair after a red run, so 4 in all. Then stop.
- Every run uses `taskset -c 0` and holds the suite lock.
- Case B (no local runs allowed): the Orchestrator does not dispatch.

## Dropped
- New rows in `ADOPT_ROWS` (C-1 to C-4).
- New required parameters on `checkAdoptPaths` (C-5).
- Injecting the master or git readers into the check.
- Reusing CAP-021's zod schema for stage 4 (it has no field paths).
- Listing every fault of a path.
- A parser reason in a message.
- A new hint constant.
- Changing `headBlob`.
- Regenerating the golden.
- A prices-specific code.
- History beyond HEAD.
- The mappings class (CAP-089).
- The `--correct` clause (CAP-045).
- A change to `src/cli/commands.ts`.

## Floor
- NFR-14: fixed ASCII text. File input appears only as a cut key in `field`.
- Stage 6 fails closed: never PRICE_CONFLICT, never accepted unchecked.
- Bounded reads of the disk file and HEAD's blob, with the bound passed in, never a literal.
- `gitRead` only: time limit, no lazy fetch.
- All or nothing, and exactly the validated bytes are recorded.
- `file` on every class refusal (R-105-2).
- The approval gate is unchanged.
- The master is read through `readMaster` only, never through a link.

## Merge order against CAP-023 and CAP-024
No order is required:
- CAP-086 does not edit `src/core/codes.ts`.
- In `docs/commands.md` the hunks are disjoint:
  - CAP-086: doctor list :136/:140, the adopt section :156-186, codes rows :351/:372/:385/:402/:403/:408;
  - CAP-024: a run section, and RUN_NOT_FOUND after REF_NOT_FOUND (:392);
  - CAP-023: the compute section.
- In `src/core/book/writer.ts`, CAP-024 changes `WriteContext.run` (:55) and CAP-086 changes `Locked`, `onLocked` and `adoptPaths` (:320-490). Adopt keeps `run: null` (ADR-0024 decision 4).
- No E-file is shared.
- The second ticket to merge merges forward, re-runs the single-file runs of its own edited files, and re-declares any moved E-line.

## Hand-off
- Orchestrator: route D-086-1 to the Architect before dispatch.
- Then dispatch `grugops-software-engineer-senior` when the owner chooses to start CAP-086. No branch is cut here.
- BA/PM: add criterion 11 (g) if the Architect picks A.
- Security/NFR at review: CURRENCY_MISMATCH, criterion 14, D-086-1 and P-2.
