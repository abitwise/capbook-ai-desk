---
id: 20261201T195001Z-tech-lead-decision-d56b6a9f
kind: decision
by: tech-lead
at: 2026-12-01T19:50:01.434Z
verified_by: 
confidence: high
refs:
  - CAP-017
supersedes: 
seal: sha256:9787fd3892af57c2936eb4110311861a0c7142c16ec32cd2aacb6c26bad8cf70
---

Tech Lead plan, CAP-017 (`positions import`), subtask cap-tl-batch8, 2026-12-01. Planned against local main df8f6f1 with `git show` only; no suite run. Inputs: the ticket (30 criteria, 64255 bytes); BA/PM gf-plan91 DoR note 68ab523a; Tech Lead notes 586b48e9 (CAP-014) and c1c6a798 (CAP-021); ADR-0007 (refused-import contract, Output), ADR-0014 (head check), ADR-0026 gf-arch13 (step 3 groups, row check stages); Security cap-074 note 800cafb8 and Orchestrator 23544e43 (F-074-1, R-074-1). Code read: src/core/{codes,result}.ts, src/core/positions/{csv,rows,store,version,commands}.ts, src/core/book/{writer,approval,input-file,versions,config}.ts, src/core/policy/commands.ts (setPolicy), src/cli/{commands,main}.ts, vitest.config.ts, docs/commands.md, and the test files named under Owner items.

## Result: SPLIT_REQUIRED (rubric rule 1)
Whole ticket, for the record: F1 = 2 (23 files), F2 = 1, F3 = 2, F4 = 1, F5 = 2, F6 = 2. Sum 10. No level.
Why it is too large for one PR:
- 23 files: 8 source and docs, 10 new tests, 5 existing test files with owner-pinned lines.
- 30 criteria, including two test-time 16 MiB fixtures and a heavy child process.
- The ticket is at 98% of its 65536-byte budget, so it cannot take Security/NFR or QE findings. Under the AGENTS.md finding rule, those travel in the ticket.

## Split, for BA/PM to cut (criteria move verbatim, with their scope, NFR and test-note lines)
- **G (new ticket, next free id; S): import groundwork.** Criterion 27 (the import-origin account check in `buildScoped`, with its gf-plan29 scope bullet, NFR line and test note). The "given the quoting function alone" vectors half of criterion 23 (ADR-0007 gf-arch18), as a pure function. No new code, no CLI, no registry. Dependencies: CAP-015 (Done). Buildable now.
- **CAP-017 (keeps the id; L): the command.** Criteria 1-22, 23 (the CLI half: the three commands and the `/bin/sh` round trip), 24-26 and 30. New dependency: G. Add a scope line: the master is read and dropped before the head is read (the F-074-1 floor stays with the code).
- **B (new ticket, next free id; M): positions import at the write bounds.** Criteria 28 and 29, with:
  - the gf-plan47, gf-plan51 and gf-plan62 NFR lines and test notes;
  - the open points from the gf-plan51 test note;
  - the CAP-074 and CAP-094 dependency lines.
  It depends on CAP-017. Condition: CAP-017 stays at In UAT until B is on local main. This keeps R-074-1's acceptance condition (note 23544e43) and F-074-1 with the code, and the Orchestrator and Security/NFR confirm it.
  Rewording for BA/PM: criterion 29's last bullet becomes "the master reference is dropped before the store's head read". In this design, the row check (group 5) runs inside the writer's locked build, so the import calls `planScoped` (below), not `storeScopedVersion`.
- If BA/PM cuts exactly this, the scores below stand and no re-plan is needed.
- Contract point for BA/PM at the cut (CAP-017):
  - ADR-0007 gives `--map` only `isin|symbol`. So a row whose only identifier is an `instrument` cell has no map form.
  - Plan: `map_command: null` for such a row.
  - BA/PM confirms this, or the Architect rules.

## Scores per part
### G: MID, adapter `grugops-software-engineer-mid`, sum 4 (rules 4-5, 7)
- F1 = 1. 4 files: src/core/positions/version.ts; src/core/model/shell.ts (new); test/core/positions/import-origin.test.ts (new); test/core/model/shell.test.ts (new).
- F2 = 0. The message is exact, and so are the vectors.
- F3 = 2. Security: ADR-0021 rule 7 scope integrity, and ASVS V1.2.5 command quoting.
- F4 = 0. Precedents: the row-account TypeError at version.ts:244-246; escape.ts, a pure model helper.
- F5 = 1. Core unit tests only.
- F6 = 0. `git grep buildScoped main -- src`: one caller, store.ts:70. I checked all 50 `importOrigin(...)` and `kind: "import"` test sites; every change's origin account equals its change account, so no existing assertion moves.

### CAP-017: SENIOR, adapter `grugops-software-engineer-senior`, sum 10 (rules 6, 7)
- F1 = 2. 16 files (task list below).
- F2 = 1. The approach is set by the ADRs and the setPolicy plan/apply precedent. The data shapes and text lines are the engineer's, within the contract.
- F3 = 2. Tags:
  - data writes: the version, `state.yaml` and `imports/`;
  - public interface: a command and 9 codes;
  - security: L1 (an ASVS V5.2.1 gate condition), L3, L4 and L5;
  - test integrity: 4 owner-pinned test files.
- F4 = 1.
  - Precedents: setPolicy (src/core/policy/commands.ts:249-328, its dry-run plan and the same plan under the lock); setInstruments; readInputFile; readCsv and validateRows.
  - New: a group-3 hook in the writer; identifier resolution; the refused-import contract.
- F5 = 2. Core plus in-process CLI tests. Hostile fixtures: a FIFO, /dev/zero, a symlink, 1 MiB files, and a `/bin/sh` round trip. A golden test.
- F6 = 2. The changes reach shared contracts:
  - `WriteContext`, which every writer uses;
  - store.ts, which CAP-020 reuses;
  - the code registry and the docs table.

### B: MID, adapter `grugops-software-engineer-mid`, sum 6 (rules 5, 7)
- F1 = 1. 3 files: test/cli/positions-import-cap.test.ts (new); test/cli/positions-import-heap.test.ts (new); vitest.config.ts.
- F2 = 1. Sizes are computed with CAP-094's counter. Two points are `UNKNOWN - verify` (gf-plan51 open points): whether the dry run needs its own child run, and which master shape has the most heap per byte.
- F3 = 2. Test integrity: the HEAVY_TEST_FILES owner item. NFR-15 memory evidence.
- F4 = 0. Precedents: test/cli/positions-diff-heap.test.ts, test/cli/instruments-heap.test.ts, test/core/positions/write-cap.test.ts.
- F5 = 2. A heavy child and test-time 16 MiB fixtures.
- F6 = 0.
- A heap abort is an NFR-15 finding. It goes back with B under the AGENTS.md finding rule; it is never fixed by editing the test.

## Decided here (an engineer may deviate and record why)
- **Where the head check runs.** ADR-0014: "the guarded writer checks the head under the book lock". ADR-0026 puts `HEAD_MOVED` in group 3, before group 4's `APPROVAL_REQUIRED`.
  - New optional `WriteContext.headCheck?(): Errors | undefined`. It runs in `onLocked` (writer.ts) after `readConfig` and before the approval check (writer.ts:364).
  - The import passes a check that compares `readHeads(root).positions ?? "none"` byte for byte with `--expect-head`. CAP-020 reuses it.
  - `HEAD_MOVED` has `field: expect-head`, a fixed message and the hint "run the dry run again and pass its data.head". It has no ids and no data.
  - Dropped: a short-id form of `--expect-head`.
- **The plan step: one function for the dry run and the apply.** As setPolicy does:
  - Extract `planScoped(root, change)` from storeScopedVersion's closure (store.ts:57-119). It reads the heads, builds the version, applies both caps, gets the next number, self-parses and builds `state.yaml`.
  - storeScopedVersion keeps its behaviour by calling `planScoped`. Its tests do not move.
  - `planImport(root, input)` lives in the new src/core/positions/import.ts. It returns refused, unchanged or write. It runs:
    1. the input file read;
    2. readCsv, then validateRows;
    3. `resolveRows` (the master is read only in here, and only the resolved rows and unmapped entries are returned);
    4. `CURRENCY_MISMATCH` and `ROW_DUPLICATE`;
    5. merging the errors in stage order, then line order;
    6. the cut at `CHECK_ERRORS_MAX`;
    7. `CASH_NEGATIVE`;
    8. `planScoped`;
    9. adding `imports/<id16>.csv` to the change set.
  - The dry run calls `planImport` with no lock.
  - The apply calls it inside `applyChangesOrUnchanged`, as setPolicy does at src/core/policy/commands.ts:293-314.
  - The criterion 29 line for review: `resolveRows` returns before `planScoped` reads the head.
- **The `imports/<id16>.<ext>` file.** `<ext>` is the literal `csv` (= `origin.format`) and is never taken from the file argument. `id16` = the first 16 hex characters of `origin.file`. An identical existing file is allowed by the writer's immutability check (writer.ts:166-176).
- **Usage checks.** Reuse CAP-021's `CommandSpec.checkFlags?` hook (note c1c6a798).
  - `requiredFlags: ["account"]`.
  - `checkFlags` gives `FLAG_MISSING field: expect-head` on an apply. So criterion 12's order is account, then expect-head.
  - It also gives `FLAG_VALUE_INVALID field: source` for a value outside `[a-z0-9][a-z0-9-]{0,63}`, with a message that holds no argv text.
  - The rest of the spec: `takesAsOf: true`; `opensBook: true`; `mutates` and `gated` are `applies`; positionals 1..1; options `account`, `source`, `dry-run`, `expect-head` (no `--map` and no `--run`).
  - Registered last in DEFAULT_COMMANDS, after `prices set`.
- **The exact commands.** Each is a list of arguments joined with G's quoting function.
  - `retry_command` = `capdesk positions import <file as given> --account <account> [--source <source>, when given] --as-of <resolved as-of> --dry-run`.
  - The file is taken as given and never made absolute, so no home or temp path is written into output. `--book` is dropped; the agent runs from the book.
  - `map_command` = the retry arguments with `--map <isin|symbol>:<value>=<instrument-id>` placed before `--dry-run`.
    - It uses `isin` when the row has one, otherwise `symbol`. `AMBIGUOUS_*` uses its own kind.
    - `<instrument-id>` is literal placeholder text.
  - `add_command` is the fixed ADR-0009 string.
- **`instrument_draft`.** YAML text: the `stringifyBook` output of a one-entry `instruments set` file, with `id`, `name`, `type` and `sleeve` set to null. The agent copies it unchanged (criterion 25).
- **Messages.**
  - `CASH_NEGATIVE` names the account from the `--account` argv value (argv text in a message has a precedent: main.ts `AS_OF_INVALID`), never the cell's bytes. It names the currency after the cells step has passed it as `[A-Z]{3}`.
  - `CURRENCY_MISMATCH` names both validated currencies.
  - `ROW_DUPLICATE` names the first line by number.
  - The `COLUMN_UNKNOWN` cut message is fixed text.
  - No other CSV text goes into a `message` or `hint` (L3).
- **Data.**
  - A passing dry run returns `{head, id, positions, cash, diff}`. `diff` is `diffVersions(head, built)`. On NO_CHANGE, `id` and `diff` are null.
  - The apply returns `{id, file}`, as setPolicy does.
  - A refusal from the row check returns `{unmapped, retry_command, errors_total}`. No other refusal returns `errors_total`.
  - Text mode: the `policyRefusalText` cut line, then the labelled `unmapped` lines (ADR-0007 gf-arch31, with quoteValue for free-text slots).

## Dev tasks
### G (branch from local main now; red first)
- G1 src/core/positions/version.ts: in `buildScoped`, next to the row-account check (:244-246), throw `TypeError("buildScoped: the import origin names another account")` when `origin.kind === "import"` and `origin.account !== change.account`.
  - test/core/positions/import-origin.test.ts holds criterion 27 verbatim, after the store-guard.test.ts and cap015-qe2.test.ts patterns. Given heads A and B, when storeScopedVersion is called for A with an origin for B, then:
    - it throws the exact TypeError;
    - the marker ids are absent from the message, the stack, the JSON and the own properties;
    - the book is byte-identical and no lock is left;
    - the next call for A gets the next number.
  - The same case through `buildScoped` directly, on a head, on a null head, and on an unchanged change.
  - A `manual` origin is stored as before.
- G2 src/core/model/shell.ts: `quoteArg(s)` and `joinCommand(args)`, under the ADR-0007 gf-arch18 rule.
  - test/core/model/shell.test.ts: the criterion 23 vectors exactly (`ETF-WORLD`, `'A 1'`, `'a'\''b'`, `'$(id)'`, `'~x'`, `'é'`, `''`, `'isin:IE00B4L5Y983=ETF-WORLD'`), plus `=` and `~` never bare.
- G3 The gate per AGENTS.md (kill bound 1500 s). No owner item.

### CAP-017 (branch from local main after CAP-021 and G merge, with CAP-014 on main for the golden test; red first; owner commit last)
- T1 Registry. Red: a new `it` in codes.test.ts checks the 9 codes and kinds, each documented once, and that the `DECIMAL_INVALID` cell contains `positions import`.
  - src/core/codes.ts gets one block at the end: the six CSV_* and COLUMN_* codes, `HEAD_MOVED` and `ROW_UNMAPPED` (all exit 2), and `CASH_NEGATIVE` (a warning).
  - docs/commands.md: the rows in code-unit order; `positions import` added to the `DECIMAL_INVALID` cell; a `### positions import ...` section; one usage sentence for the `--expect-head` condition.
- T2 writer.ts `headCheck`. test/core/book/writer-head-check.test.ts covers:
  - a mismatch with an approval gives only `HEAD_MOVED`;
  - a mismatch with no approval gives only `HEAD_MOVED` (group 3 before group 4);
  - a match with no approval gives `APPROVAL_REQUIRED`;
  - the check runs under the lock;
  - every refusal leaves the book byte-identical;
  - a writer without `headCheck` is unchanged.
- T3 store.ts `planScoped` extraction. No test moves. One new case: `planScoped` and `storeScopedVersion` give the same bytes and id for the same change.
- T4 src/core/positions/import.ts. test/core/positions/import.test.ts covers:
  - the stage order: an input fault alone; the CSV stage stops; every header fault is listed;
  - cells before resolution (criterion 13);
  - resolution in order: instrument column, unique ISIN, unique symbol; `AMBIGUOUS_ISIN` and `AMBIGUOUS_SYMBOL`;
  - `CURRENCY_MISMATCH`; `ROW_DUPLICATE` across identifiers and for cash (criteria 9, 10);
  - the 200 cut and `errors_total` (criterion 19 at core level);
  - the 64-code-point cut, including astral characters (criterion 21);
  - `CASH_NEGATIVE` and `-0` (criterion 15);
  - the draft, and the commands through G.
- T5 src/cli/commands.ts `positionsImportCommand`, `text` and `refusalText`.
  - test/cli/positions-import.test.ts covers criteria 1-15, 23 (CLI half: `/bin/sh -c` with a NUL-printing `capdesk` function), 24, 25 (needs CAP-011, on main), 26 and 30.
  - Each refusal asserts the snapshot and the ledger count.
- T6 test/cli/positions-import-input.test.ts covers criteria 16-22:
  - a FIFO and /dev/zero, within the default timeout and under 200 MB RSS;
  - a 1048576-byte file, a 1048577-byte file and a symlink;
  - the two Security 1 MiB shapes in both output modes;
  - the hostile header in text mode.
- T7 test/cli/positions-import-golden.test.ts: the dry run on examples/book (CAP-014), byte-identical on a second run.
- T8 The owner commit last (O-1 to O-10 below), unchanged once presented. Then the gate per AGENTS.md, plus lint, typecheck, build, the licence check and `npm test` alone.

### B (branch from local main after CAP-017 merges)
- B1 test/cli/positions-import-cap.test.ts: criterion 28, both cases (bytes and P4), dry run and apply. The head is built through `storeScopedVersion` at test time, with a declared per-block timeout.
- B2 test/cli/positions-import-heap.test.ts: criterion 29, in the instruments-heap child pattern.
  - A 1536 MiB child, run() from dist, a SIGKILL timeout covering 30-65 s of child work plus the build.
  - The head and the master are sized with CAP-094's counter.
  - Record maxRSS and wall time; never assert them.
  - The HEAVY_TEST_FILES entry goes in the same commit (O-11).
- B3 The gate per AGENTS.md; record the heavy-file wall time.

## Owner items (exact text at df8f6f1; positions after CAP-021's O-1 to O-11 in note c1c6a798 noted)
### CAP-017
- test/core/codes.test.ts
  - O-1, insert after :117 (after CAP-021's CAP021 const once it has merged):
    `// positions import (CAP-017): the six CSV_* and COLUMN_* codes (ADR-0026 gf-arch13),`
    `// HEAD_MOVED (ADR-0014), ROW_UNMAPPED (ADR-0007) and the warning CASH_NEGATIVE (ADR-0018).`
    `const CAP017 = ["CSV_ENCODING_UNSUPPORTED", "CSV_SEPARATOR_UNSUPPORTED", "CSV_MALFORMED", "COLUMN_MISSING", "COLUMN_UNKNOWN", "COLUMN_DUPLICATE", "HEAD_MOVED", "ROW_UNMAPPED", "CASH_NEGATIVE"];` (as prettier wraps it)
  - O-2, :151 title.
    - At df8f6f1 the title ends `...the 6 CAP-010 codes and the 2 CAP-011 codes", () => {`.
    - After CAP-021 it ends `...the 2 CAP-011 codes and the 2 CAP-021 codes", () => {`.
    - New: `...the 2 CAP-011 codes, the 2 CAP-021 codes and the 9 CAP-017 codes", () => {`.
  - O-3, :161: old `    expect(keys).toHaveLength(68);` (after CAP-021; 66 at df8f6f1), new `    expect(keys).toHaveLength(77);`.
  - O-4: insert after `        ...CAP021,` (df8f6f1 :174 `        ...CAP011,`): `        ...CAP017,`.
  - O-5, the warnings list at :332-339: insert `      "CASH_NEGATIVE",` after :338 `      "SLEEVES_UNCHECKED",`. This needs CASH_NEGATIVE to be the last warning in CODES (T1 puts it last).
  - Not moved: :226-240, :272-290, the exit-1 list at :341.
- test/cli/book.test.ts
  - O-6: insert after `      ["prices set", true, true],` (CAP-021 O-8; df8f6f1 after :170): `      ["positions import", true, [true, false]],`.
  - O-7: insert after `      "prices set",` (CAP-021 O-9; df8f6f1 after :217): `      "positions import",`.
  - O-8a: insert before the argvFor doc comment (df8f6f1 :115; after CAP-021's FLAG_VALUE block):
    `/** Flags a command requires on some forms only (CAP-017: --expect-head on the positions import apply). */`
    `const FORM_FLAGS: Record<string, string[]> = {`
    `  "positions import": ["--expect-head", "none"],`
    `};`
  - O-8b, the doc comment: old ``/** argv for a spec: its words, `--<flag> <valid value>` per required flag, `x` per required positional. */`` (CAP-021 O-6) new ``/** argv for a spec: its words, `--<flag> <valid value>` per required flag, its form flags, `x` per required positional. */``.
  - O-8c: insert after the requiredFlags expression in argvFor (df8f6f1 :119; after CAP-021's 4-line O-7): `    ...(FORM_FLAGS[spec.name] ?? []),`.
  - Why: without `--expect-head`, the apply form stops at usage with `FLAG_MISSING`, so :175-191 (NOT_A_BOOK), :193-203 and :212-235 (PROFILE_DENIED) would fail for positions import.
- test/cli/out-of-band-write.test.ts
  - O-9a: insert the O-8a block before :551 (`describe("every registered writer runs step 2a", () => {`), after CAP-021's O-10a block.
  - O-9b: insert after the requiredFlags expression (df8f6f1 :565; after CAP-021's 4-line O-10b): `        ...(FORM_FLAGS[spec.name] ?? []),`.
  - Why: :558-578 would get `FLAG_MISSING`, not `OWNER_EDIT`.
- test/cli/stderr-lines.test.ts
  - O-10: insert a `"positions import"` row before :133 (the `};` closing the C3 table, after the `"instruments set"` row at :126-132).
  - The :135-149 loop throws for a command that has a refusalText and no row.
  - The row is a `fail("positions import", AS_OF, [{ code: "ROW_UNMAPPED", message: "unmapped" }], { errors_total: 250, unmapped: [<one entry with FORGED in account, identifiers.symbol and the three command slots>], retry_command: FORGED })`. The engineer fixes its exact text to the refusalText labels and presents it unchanged.

### B
- vitest.config.ts O-11: insert after :12 (`  "test/cli/positions-diff-heap.test.ts",`) the line `  "test/cli/positions-import-heap.test.ts",`. It goes before CAP-021's `  "test/cli/prices-heap.test.ts",` (code-unit order).

### G
- None. New test files only.

## Dropped, floor
- Dropped:
  - `--map` and saved mappings (CAP-018); `--run` and proposals (CAP-050); JSON import (CAP-019);
  - a short-id `--expect-head`; `--book` in the exact commands; an absolute file path in the commands; `<ext>` from the file name;
  - `data.head` on `HEAD_MOVED`; a new sort of the errors; a truncation flag in JSON.
- Floor:
  - NFR-10: exit 2 and 0 bytes changed on every refusal, the dry run included.
  - L1: the input read first, only those bytes parsed and stored, the 1 MiB cap.
  - L3 and L4: data slots only; text-mode escapes.
  - L5: quoting.
  - ADR-0002 rule 4 YAML escaping of the stored version; the raw file stored byte for byte.
  - Compliance C5: `origin.source` comes only from `--source`.
  - ADR-0021 rule 7: G.
  - F-074-1: the master is dropped before the head read.
  - NFR-01 determinism, with the as-of from argv.
  - No skip.
  - NFR-08: synthetic data only.

## Parallel build and merge order
- G: build now, in parallel with CAP-021 and CAP-014. It touches no file of either (In Development 2/3, so a slot is free).
- CAP-017 must wait. It is not built in parallel with CAP-021; cut it from local main after CAP-021 and G merge.
  - The file overlap with CAP-021:
    - src/core/codes.ts (`DECIMAL_INVALID`: CAP-021 registers it; CAP-017 adds `positions import` to its docs cell only);
    - src/cli/commands.ts (DEFAULT_COMMANDS; the `checkFlags` hook CAP-017 reuses);
    - src/cli/main.ts;
    - docs/commands.md;
    - test/core/codes.test.ts :117, :151, :161, :174;
    - test/cli/book.test.ts :115-124, :162-171, :213-219;
    - test/cli/out-of-band-write.test.ts :551-571;
    - vitest.config.ts :12 (B).
  - Building in parallel would mean a second CommandSpec hook and a duplicate registry key, and every owner item would be presented twice.
  - CAP-014 merging first also gives CAP-017 the example book for its golden test.
  - Fallback if CAP-021 is Blocked: the Orchestrator may cut CAP-017 without it. CAP-017 then registers `DECIMAL_INVALID` (10 codes, 66 -> 76) and adds `checkFlags` with CAP-021's exact signature and placement. Whichever merges second rebases and re-presents its owner items.
- Merge order: CAP-014, CAP-021 (either order), and G; then CAP-017; then B. CAP-017 holds at In UAT until B is on local main.
- Board: no move by the Tech Lead. CAP-017 stays in Ready and goes back to BA/PM for the cut. The Orchestrator then moves G to Ready for Dev and dispatches `grugops-software-engineer-mid`.
