---
id: 20261206T101624Z-tech-lead-decision-f5ca42ca
kind: decision
by: tech-lead
at: 2026-12-06T10:16:24.477Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-01
  - NFR-10
  - NFR-14
  - ADR-0007
  - ADR-0014
  - ADR-0018
  - ADR-0026
  - 20261201T195001Z-tech-lead-decision-d56b6a9f
  - 20261206T075149Z-system-analyst-observation-42969241
  - 20261206T075926Z-architect-design-decision-1688c5bb
  - 20261206T075940Z-architect-design-observation-98caeda4
  - 20261206T080509Z-ba-pm-decision-ca7e04ac
  - 20261206T080511Z-ba-pm-observation-437eae9f
  - 20261206T100756Z-orchestrator-decision-61daf04d
supersedes: 
seal: sha256:7450e8ac1130fc7a1520c821b94e8a2b6c98f9e8482befe016f1d8cdf34fd7b6
---

Tech Lead re-plan, CAP-017 (`positions import`), subtask cap-017-tl, 2026-12-06. It replaces the CAP-017 part of plan 20261201T195001Z-tech-lead-decision-d56b6a9f (context cap-tl-batch8), which predates criteria 31-35 and the extended criteria. Planned against main 43bc461 (code read from `git archive 43bc461`, no suite run).

Inputs: the ticket (32 criteria); System Analyst note 42969241; Architect notes 1688c5bb and 98caeda4 (ADR-0007, ADR-0014 and ADR-0026, cap-017-arch); BA/PM notes ca7e04ac and 437eae9f; Orchestrator note 61daf04d. The two Needs-human items in 98caeda4 and 437eae9f were accepted by the owner, Olger: B2 (a header-only file is accepted) and A4 (the future `--as-of` residual is accepted for M0). This plan relies on both.

## Result: SENIOR, adapter `grugops-software-engineer-senior`, sum 10 (rules 6 and 7). Not SPLIT_REQUIRED.
- F1 = 2. 18 files: 6 source and docs, 8 new test and fixture files, and 4 existing test files with owner items. They are listed under Dev tasks.
- F2 = 1. ADR-0007, ADR-0014 and ADR-0026 (cap-017-arch) set the approach, and the setPolicy plan/apply split is the precedent. This note settles B5, B7, B6's order and the 0-byte file. The text-mode success lines and the golden bytes are left to the engineer, within the contract.
- F3 = 2. Tags:
  - data writes: the version, `state.yaml` and `imports/`;
  - public interface: one command and 9 codes;
  - security: L1 (an ASVS V5.2.1 gate condition), L3, L4 and L5;
  - test integrity: 4 test files with owner items.
- F4 = 1. Precedents: setPolicy (src/core/policy/commands.ts:249-328), readInputFile, readCsv, validateRows, readMaster, buildScoped and storeScopedVersion. New: a group-3 head hook in the writer, the identifier resolution and the refused-import contract.
- F5 = 2. The tests run at core level and through in-process CLI. They need hostile fixtures (a FIFO, `/dev/zero`, a symlink, 1 MiB files), out-of-band edits, a `/bin/sh` round trip and a golden file.
- F6 = 2. `WriteContext` is used by 5 src modules (cli/commands, instruments/set, policy/commands, positions/store, prices/set). store.ts is the CAP-020 reuse point. The change also reaches the code registry and the docs table.

Why it is not split:
- Criteria 31 to 35 add little code. The agreement step and two `reason`/hint values go in import.ts, and two `--expect-head` checks go in `checkFlags`. Both files are already in the plan. The rest are tests over the existing `buildScoped` and reader behaviour.
- The 16 MiB fixtures and the heap child went to CAP-123.
- BA/PM's seam (criteria 33 and 35) removes no source file and at most one test file.
- Criterion 33 is the guard against a stale `--expect-head` passing silently, and criterion 32 cannot move (FR-02).

Ticket byte budget: the ticket is 68774 bytes. That is over the 65536-byte ticket budget (`state-check.js` FINDING, before this edit). Review findings travel in the ticket under the AGENTS.md finding rule, so BA/PM should archive the readiness and board history (as gf-plan92 did) before review. This is housekeeping, not a reason to split.

## Settled here (an engineer may deviate and record why)
- **B5, the warning order on success.** Warnings come in the order of the checks that raised them.
  - Dry run: `OUT_OF_BAND_PENDING` (main.ts already puts the gate's warnings first), then `CASH_NEGATIVE` in line order, then `NO_CHANGE`.
  - Apply: `LOCK_BROKEN`, then `CASH_NEGATIVE` in line order, then `NO_CHANGE`. `applyChangesOrUnchanged` appends `NO_CHANGE` after the lock warnings, so the command puts the `CASH_NEGATIVE` list before a trailing `NO_CHANGE`.
  - A `NO_CHANGE` result still carries `CASH_NEGATIVE`, because the row check passed.
  - Any refusal carries no `CASH_NEGATIVE`. That includes `AS_OF_BEFORE_HEAD`, `HEAD_MOVED` and `VERSION_TOO_LARGE`, as ADR-0018 decision 4 says.
- **B7, the `field` values and their order on one row.**
  - `ROW_UNMAPPED` always has `field: instrument`. CAP-016 already names the identifier group `instrument` (rows.ts `VALUE_MISSING`, `COLUMN_MISSING`). The detail is in `data.unmapped[].reason` and `identifiers`.
  - `ROW_DUPLICATE` has `field: instrument` on a position row and `field: currency` on a cash row: the key column of the holding. Message `same holding as line <n>`, numbers only. Hint `keep one row per holding; rows are never summed`.
  - `CURRENCY_MISMATCH` and `ROW_DUPLICATE` are one step, the holdings step, among the rows that resolved. A row can get both, in that order: `CURRENCY_MISMATCH`, then `ROW_DUPLICATE`.
  - The first row of a key is the earliest resolved row with that key, whether or not it has a currency fault. A third repeat also names the first row.
- **The 0-byte file (the `UNKNOWN - verify` in the test notes).** Verified at 43bc461. `readInputFile` accepts it (0 bytes), and `readCsv` returns exactly one `CSV_MALFORMED`, `line: 1`, message `the file is empty: no header row` (csv.ts; pinned by test/core/positions/csv.test.ts:228, which also covers a file holding only a BOM).
  - It is a CSV-stage refusal, not `COLUMN_MISSING` and not a header-only import. `data` is `{errors_total: 1, unmapped: [], retry_command}`.
  - BA/PM should correct the criterion 34 test note, which says `COLUMN_MISSING`.
- **B6, the order of the reads.** The order is the input read, then the CSV stage, then `validateRows`. A result made only of `COLUMN_*` errors is the header stage, and it stops there.
  - Only then is the master read (`readMaster`), for every file that reaches the rows stage: cash-only files, header-only files and files with cell faults.
  - So a CSV or header fault is reported without reading the master.
  - A master fault is the only error, with no row-check `data` keys.
  - Then come the resolution, the holdings step, the cut and `planScoped`, which reads the head.
  - A head fault is the reader's `FILE_*` error, alone. A head that is `FILE_MISSING` keeps `data.missing` (the store.ts precedent).
- **ROW_UNMAPPED text.** Message `the row maps to no single instrument in the instrument master`. Hints:
  - ADR-0007 fixes the hint for a row with an `instrument` cell (gf-arch86) and for `IDENTIFIERS_DISAGREE` (cap-017-arch).
  - For `NOT_IN_MASTER` with no `instrument` cell, this plan's text is `add the instrument with the add command, or bind the identifier to an instrument in the instrument master with the map command, then run the retry command`.
  - For `AMBIGUOUS_ISIN` and `AMBIGUOUS_SYMBOL`: `the identifier matches more than one instrument in the instrument master; bind it to one with the map command, then run the retry command`.
- **`--expect-head` and `--source` (checkFlags, from argv, before the book).**
  - `checkFlags` skips an empty value (SA E3), and it uses `=== undefined` for "absent".
  - Its order is `expect-head`, then `source`.
  - On an apply with `--expect-head` absent: `FLAG_MISSING`.
  - On a dry run with a non-empty `--expect-head`: `FLAG_NOT_APPLICABLE`. Message `--expect-head applies only to positions import without --dry-run`; hint `run the dry run without --expect-head and pass its data.head on the apply`.
  - On an apply with a value that is neither `none` nor `FULL_ID` (versions.ts:49): `FLAG_VALUE_INVALID`.
  - For `--source` outside `[a-z0-9][a-z0-9-]{0,63}`: `FLAG_VALUE_INVALID`.
  - No message or hint holds argv text.
  - `requiredFlags: ["account"]`, so criterion 12 lists `account` before `expect-head`. No main.ts change is needed, because `checkFlags` gets `dry-run` in `values`.
- **`HEAD_MOVED`.** A new optional `WriteContext.headCheck?(): Errors | undefined`.
  - It runs in `onLocked` (writer.ts) after `readConfig` and before the approval check: group 3 before group 4, under the lock.
  - The import passes `expectHead(root, expected)` from import.ts. It compares `readHeads(root).positions ?? "none"` byte for byte with the flag, and a `readHeads` failure returns that failure's errors. CAP-020 reuses it.
  - `field: expect-head`, message `the positions head moved since the dry run`, hint `run the dry run again and pass its data.head`. No ids go in the error.
- **The plan step.**
  - `planScoped(root, change)` is extracted from storeScopedVersion's closure (store.ts:57-119). It keeps the same calls in the same order. parse-work-order-qe.test.ts and cap009-qe-head-read.test.ts spy on those calls, and they must pass unchanged.
  - It also returns the head version, the head id and the built version for the dry run's diff.
  - The dry run calls it with no lock. The apply calls it inside `applyChangesOrUnchanged`, as setPolicy does.
  - The line for review (F-074-1): `resolveRows` returns, and the master entries are out of scope, before `planScoped` reads the head.
- **The raw file and `origin`.**
  - `origin` is `{kind: import, account: --account, file: sha256:<hex of the bytes read>, format: csv, source: --source or generic}`.
  - The change set adds `imports/<first 16 hex>.csv` with the bytes as read. `<ext>` is the literal `csv`.
  - The approval items are `[{kind: positions, id: <version id>}]`.
- **The exact commands** (CAP-122 `joinCommand`).
  - `retry_command` is `capdesk positions import <file as given> --account <a> [--source <s> when given] --as-of <resolved> --dry-run`.
  - `map_command` adds `--map <kind>:<value>=<instrument-id>` before `--dry-run`. The kind follows ADR-0007 (cap-017-arch), `<instrument-id>` is literal placeholder text, and the value is `null` per that ruling.
  - `add_command` is the ADR-0009 string.
  - `instrument_draft` is the YAML text `stringifyBook` writes for a one-entry `instruments set` file, with `id`, `name`, `type` and `sleeve` null.
- **Data.**
  - A passing dry run: `{head: <id|none>, id, positions, cash, diff}`, where `diff` is `diffVersions(head, built)`. On `NO_CHANGE`, `id` and `diff` are `null` (A3).
  - The apply: `{id, file}`.
  - Every row-check refusal (input, CSV, header or rows stage): `{errors_total, unmapped, retry_command}`. No other refusal has them.
- **Text mode.**
  - Every refusalText line must match `^ {2}[a-z]+: ` (stderr-lines C3).
  - The lines, in this order: the cut line `  shown: 200 of <N> errors; fix these and run the command again to see the rest.`; then per kept entry `  unmapped: line <n>, reason <REASON>`, `  instrument: ` / `  isin: ` / `  symbol: ` for the identifiers the row carries (quoteValue), `  add: `, `  map: ` (none when null), and `  draft: ` (value escape); then `  retry: `.
  - Commands and the draft go through escapeValue.
  - It returns "" when `data` has no `unmapped`.

## Dev tasks (cut from main 43bc461 or later; red first; owner commit last)
- T1 Registry and docs.
  - src/core/codes.ts: one block at the end. The six `CSV_*`/`COLUMN_*` codes, `HEAD_MOVED` and `ROW_UNMAPPED` are exit 2; `CASH_NEGATIVE` is a warning and the last warning in `CODES`.
  - docs/commands.md:
    - the 9 rows, in code-unit order;
    - `positions import` added to the cells of `DECIMAL_INVALID`, `VALUE_INVALID`, `VALUE_MISSING`, `FLAG_NOT_APPLICABLE`, and `FILE_MISSING`/`FILE_MODIFIED` (`instruments.yaml`);
    - the global-flags "Built and gated so far" line;
    - a `### positions import ...` section: usage, the row check order with the master-read placement, the four `reason` values, the `field` values, the warning order, the `data` keys, the text labels and the 0-byte file.
  - Raw escape-set characters are written as `\u{...}`, never raw (escape-source.test.ts).
  - Given the registry after T1, when the codes tests run with O-1..O-5, then the registry equals the docs table, with the kinds, the exits and the warning list.
- T2 src/core/book/writer.ts `headCheck`. New test/core/book/writer-head-check.test.ts:
  - a mismatch with an approval gives only `HEAD_MOVED`;
  - a mismatch with no approval gives only `HEAD_MOVED`;
  - a match with no approval gives `APPROVAL_REQUIRED`;
  - a pending OWNER_EDIT plus a mismatch gives OWNER_EDIT (the scan comes first);
  - the lock file exists while `headCheck` runs;
  - every refusal leaves the book byte-identical and leaves no lock behind;
  - a writer without `headCheck` behaves as before (the existing writer tests are the guard).
- T3 src/core/positions/store.ts `planScoped`. New test/core/positions/plan-scoped.test.ts:
  - given bookV1 and a change, `planScoped` and `storeScopedVersion` give the same id, file and bytes;
  - an unchanged change gives `unchanged`;
  - an earlier as-of gives the same `AS_OF_BEFORE_HEAD`.
  - No existing store test moves.
- T4 src/core/positions/import.ts (new): `expectHead`, `resolveRows` (ADR-0014 steps 1-4), `planImport` and `importPositions` (the dry run and the apply), in the B6 order above. New test/core/positions/import.test.ts covers:
  - the stage order;
  - the 9 criterion-32 cases;
  - `AMBIGUOUS_ISIN` over two master entries that share an ISIN, written out of band;
  - the holdings step, including one row with both errors;
  - the 200 cut;
  - the 64-code-point cut, astral characters included;
  - `CASH_NEGATIVE` and the `-0` forms;
  - the draft;
  - the commands through `joinCommand`;
  - the per-reason hints;
  - `field` values;
  - the 0-byte file;
  - the header-only file.
- T5 src/cli/commands.ts `positionsImportCommand`.
  - The spec: `takesAsOf` true; `opensBook` true; `mutates` and `gated` are `applies`; options `account`, `source`, `dry-run`, `expect-head`; positionals 1..1; `requiredFlags` `["account"]`; `checkFlags`, `text` and `refusalText` as above.
  - It is registered last in DEFAULT_COMMANDS.
  - New test/cli/positions-import.test.ts: criteria 1-15, 23 (CLI half, `/bin/sh -c` with a NUL-printing `capdesk` function), 24, 25, 26 and 30, plus the docs cells. Each refusal asserts the snapshot and the ledger.
- T6 New test/cli/positions-import-rules.test.ts:
  - criteria 31-35;
  - the 0-byte file;
  - the B5 order: a `-250.00` cash row on a `NO_CHANGE` dry run and apply gives `[CASH_NEGATIVE, NO_CHANGE]`, and with an out-of-band edit the dry run gives `[OUT_OF_BAND_PENDING, CASH_NEGATIVE, NO_CHANGE]`; `AS_OF_BEFORE_HEAD` with a negative cash row gives no `CASH_NEGATIVE`;
  - the B7 `field` values in criteria 1, 7, 9, 10, 13 and 32, and one row with both `CURRENCY_MISMATCH` and `ROW_DUPLICATE`.
- T7 New test/cli/positions-import-input.test.ts: criteria 16-22. This covers the FIFO and `/dev/zero` within the default timeout and under 200 MB RSS, the files of 1048576 and 1048577 bytes, the symlink, the two Security/NFR 1 MiB shapes in both output modes, and the hostile header in text mode.
- T8 New test/cli/positions-import-golden.test.ts and a golden fixture under test/fixtures/positions/:
  - Given a temporary book built with `init`, then `instruments set` from examples/book/instruments.yaml;
  - when examples/book/account-a.csv is dry-run with `--account DEMO-A-0001 --as-of 2026-11-27`, with `--json` and in text mode;
  - then the output equals the golden file, and a second run is byte-identical.
- T9 The owner commit is last: O-1..O-10, unchanged once presented. Then the gate per AGENTS.md: lint, typecheck, the gate run with the skip count, the registry check, build, the licence check and `npm test` alone.

## Owner items: every edit to an existing test file, at 43bc461, each signed by the owner by name
- test/core/codes.test.ts
  - O-1: insert after :120 (`const CAP021 = ["DECIMAL_INVALID", "PRICE_CONFLICT"];`):
    - `// positions import (CAP-017): the six CSV_* and COLUMN_* codes (ADR-0026 gf-arch13),`
    - `// HEAD_MOVED (ADR-0014), ROW_UNMAPPED (ADR-0007) and the warning CASH_NEGATIVE (ADR-0018).`
    - `const CAP017 = ["CSV_ENCODING_UNSUPPORTED", "CSV_SEPARATOR_UNSUPPORTED", "CSV_MALFORMED", "COLUMN_MISSING", "COLUMN_UNKNOWN", "COLUMN_DUPLICATE", "HEAD_MOVED", "ROW_UNMAPPED", "CASH_NEGATIVE"];`, as prettier wraps it.
  - O-2: in the :154 title, the end `..., the 2 CAP-011 codes and the 2 CAP-021 codes", () => {` becomes `..., the 2 CAP-011 codes, the 2 CAP-021 codes and the 9 CAP-017 codes", () => {`.
  - O-3: at :164, `    expect(keys).toHaveLength(68);` becomes `    expect(keys).toHaveLength(77);`.
  - O-4: insert after :178 (`        ...CAP021,`): `        ...CAP017,`.
  - O-5: insert after :376 (`      "SLEEVES_UNCHECKED",`): `      "CASH_NEGATIVE",`.
- test/cli/book.test.ts
  - O-6: insert after :180 (`      ["prices set", true, true],`): `      ["positions import", true, [true, false]],`.
  - O-7: insert after :228 (`      "prices set",`): `      "positions import",`.
  - O-8a: insert before :121 (the argvFor doc comment):
    - `/** Flags a command requires on some forms only (CAP-017: --expect-head on the positions import apply). */`
    - `const FORM_FLAGS: Record<string, string[]> = {`
    - `  "positions import": ["--expect-head", "none"],`
    - `};`
    - a blank line.
  - O-8b: at :121, ``/** argv for a spec: its words, `--<flag> <valid value>` per required flag, `x` per required positional. */`` becomes ``/** argv for a spec: its words, `--<flag> <valid value>` per required flag, its form flags, `x` per required positional. */``.
  - O-8c: insert after :128 (`    ]),`): `    ...(FORM_FLAGS[spec.name] ?? []),`.
  - Why: the apply form without `--expect-head` stops at usage with `FLAG_MISSING`, so :185-201, :203-213 and :222-246 would fail.
- test/cli/out-of-band-write.test.ts
  - O-9a: insert the O-8a block before :557 (`describe("every registered writer runs step 2a", () => {`).
  - O-9b: insert after :574 (`        ]),`): `        ...(FORM_FLAGS[spec.name] ?? []),`.
  - Why: :557-590 would get `FLAG_MISSING`, not `OWNER_EDIT`.
- test/cli/stderr-lines.test.ts
  - O-10: insert a `"positions import"` row before :133 (the `  };` that closes the C3 table, after the `"instruments set"` row at :126-132).
  - The row: `fail("positions import", AS_OF, [{ code: "ROW_UNMAPPED", message: "unmapped" }], { errors_total: 250, unmapped: [{ line: 2, account: FORGED, identifiers: { symbol: FORGED }, reason: "NOT_IN_MASTER", instrument_draft: FORGED, add_command: FORGED, map_command: FORGED }], retry_command: FORGED })`.
  - The engineer presents the exact prettier text, unchanged after that.
  - Why: the :135-149 loop throws for a command that has a refusalText and no row.
- No other existing test changes. These need no edit:
  - out-of-band-read.test.ts: its filter excludes a predicate `mutates`;
  - the other DEFAULT_COMMANDS spreads: none of them iterates;
  - test/kit/role-files.test.ts: it already lists `positions import`.
  Any other moved line goes to the owner by name.

## Merge order and prerequisites
- Met at 43bc461: CAP-122 (`quoteArg`/`joinCommand` and the `buildScoped` origin guard), CAP-021 (`checkFlags` and `DECIMAL_INVALID`), CAP-014 (examples/book), CAP-011, CAP-055, CAP-057, CAP-064, CAP-065, CAP-067 and CAP-075. The owner answered B2 and A4 (note 61daf04d). Dispatchable now.
- CAP-022, planned in parallel. It has no shared source logic, so the two can be built at the same time. Both append to src/core/codes.ts, docs/commands.md and DEFAULT_COMMANDS, and both edit the same owner lines in test/core/codes.test.ts (title, count, union and warning list).
  - Whichever merges second rebases and presents its owner items again.
  - For CAP-017 after CAP-022: O-3 becomes 69 -> 78, O-2 and O-4 follow CAP-022's lines, and O-5 is placed by the registry order of the warnings.
  - Seen in passing for CAP-022's planner: registering `compute` also moves the test/cli/book.test.ts :170-181 projection.
- After CAP-017 come CAP-123 (criteria 28-29), then CAP-020 (reuses `headCheck`, `expectHead` and the `--expect-head` form check), CAP-018 (`--map`) and CAP-050 (`--run`). CAP-017 holds at In UAT until CAP-123 is on local main (R-074-1, F-074-1).
- Before review, BA/PM brings the ticket under its 65536-byte budget and corrects the criterion 34 0-byte test note.

## Dropped
- `--map` and saved mappings (CAP-018); `--run` and proposals (CAP-050); JSON import (CAP-019).
- A short-id or upper-case `--expect-head`; `--book` and an absolute path in the exact commands; `<ext>` from the file name.
- `data.head` on `HEAD_MOVED`; a new sort of the errors; a truncation flag in JSON.
- A per-identifier `field` on `ROW_UNMAPPED`; a `data` slot on the problem shape; any clock check (A4).

## Floor
- NFR-10: exit 2 and 0 bytes changed on every refusal, the dry run included.
- L1: the input read first, with only those bytes parsed and stored.
- L3: data slots only, plus the two A2 message kinds (checked currency codes and the `--account` argv value), which Security/NFR confirms.
- L4 text escapes and L5 quoting.
- ADR-0002 rule 4: the YAML escaping of the stored version; the raw file stored byte for byte.
- Compliance C5: `origin.source` comes only from `--source`.
- F-074-1: the master is dropped before the head is read.
- FR-02: no silent pick between identifiers.
- NFR-01: the as-of comes from argv.
- No skip.
- NFR-08: synthetic data only.
