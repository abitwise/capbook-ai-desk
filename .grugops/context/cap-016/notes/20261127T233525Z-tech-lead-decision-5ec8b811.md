---
id: 20261127T233525Z-tech-lead-decision-5ec8b811
kind: decision
by: tech-lead
at: 2026-11-27T23:35:25.385Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - CAP-017
  - CAP-005
  - CAP-001
  - CAP-006
  - EPIC-001
  - FEAT-003
  - ADR-0001
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0026
  - NFR-10
  - NFR-14
  - memory-bank/plans/tickets/CAP-016.md
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
supersedes: 
seal: sha256:cb55bff3968b55d4be3a62e4602e4558cd980664b8da8ad1e63230efc6b41db0
---

Tech Lead plan for CAP-016, RFC 4180 CSV reader and generic row validation (Workflow 04 step 2). Subtask cap-016-tl. Level: mid. Adapter: grugops-software-engineer-mid. Sum: 6.

Read: memory-bank/plans/tickets/CAP-016.md; ADR-0001 (CSV row: hand-written reader in src/core/positions, no dependency), ADR-0002 rule 5 (decimal pattern), ADR-0006 "Generic CSV (M0)", ADR-0007 (refusal contract: one error per failing row, "invalid values keep their own validation codes"), ADR-0026 (ROW_ACCOUNT_MISMATCH, ROW_DUPLICATE); FEAT-003 behaviour table; gf-plan5 (BA/PM recommendation 1st, --account out of scope); CAP-017 ticket (consumer). Context cap-016 held no notes.

## Base branch
- Cut `grugops/ticket-to-pr-CAP-016` from `grugops/ticket-to-pr-CAP-005` at 685848f (CAP-005 rebased on CAP-001 73c3bc8).
  - CAP-001 gives the toolchain, fast-check and the src/core lint tier.
  - CAP-005 gives `isDecimalString` (src/core/model/num.ts), the single ADR-0002 rule 5 pattern. Reuse it; do not copy the regex.
- Not on CAP-006. CAP-016 needs nothing from it, so it can run next to CAP-006. The files are disjoint (src/core/positions and test/core/positions vs src/cli, src/core/codes.ts, result.ts), so merge order does not matter.
- Upstream movement: CAP-001 has a pending Security/NFR fix R1 (eslint.config.js block for src/core/**/*.{js,mjs,cjs}, note 20261127T232715Z-security-nfr-observation-96aaf0e7); CAP-005 rebases onto it. CAP-016 touches neither file, so its rebase is mechanical: `git rebase --onto <new CAP-005 head> 685848f grugops/ticket-to-pr-CAP-016`, then the full gate again. The new .ts files are unaffected by R1. A human decides the PR base.

## Measured facts (2026-11-27, git at 685848f)
- `isDecimalString(s: unknown): boolean` is exported from src/core/model/num.ts, pattern `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`.
- fast-check ^4.11.0 is a devDependency since CAP-001; canonical.test.ts uses `{ numRuns: 1000 }` (precedent).
- eslint.config.js: src/core/positions falls only in tier (a) (all of src/core): no clock, Intl, network, global object. `TextDecoder` is not banned. Tier (b) (no fs) covers model, context, artifacts only; the reader stays pure by plan and review.
- No code under src/core/positions exists. Callers today: 0. Planned consumer: CAP-017 (positions import), which already names ROW_ACCOUNT_MISMATCH "from the CAP-016 reader".
- No ADR names codes for a semicolon separator, a decimal comma, a missing column, a malformed number or malformed CSV. ADR-0007 says invalid values keep their own validation codes; ADR-0026 rejects one generic INPUT_INVALID because agents branch on the code.

## Where the change reaches
- New module src/core/positions (named by ADR-0001 and the ticket).
- Consumer: CAP-017 calls readCsv then validateRows, maps each CsvProblem to the CAP-006 Problem (adding `file`), and registers the new codes in src/core/codes.ts and docs/commands.md. The CAP-006 criterion 5 test then fails until each code is documented, so none can ship undocumented.
- No CLI, flag, config, export or package.json change. src/index.ts unchanged.

## Error codes (Tech Lead defaults, all exit 2 when CAP-017 registers them; Architect may rename before CAP-017 registers them, as for CAP-006's usage codes in gf-arch8)
- CSV_SEPARATOR_UNSUPPORTED: line 1; the header record is one field that contains `;`. Message names the `;` separator; hint: export with comma separator and `.` decimal point.
- CSV_MALFORMED: line; RFC 4180 syntax and shape: invalid UTF-8, an unterminated quoted field, a `"` inside an unquoted field, text after a closing quote, a lone CR outside quotes, a blank line, a record whose field count differs from the header, empty input (no header).
- COLUMN_MISSING: line 1, field = column name.
- COLUMN_UNKNOWN: line 1, field = column name (ADR-0006 refuses unknown keys elsewhere to catch typos).
- COLUMN_DUPLICATE: line 1, field = column name.
- DECIMAL_INVALID: line, field; a figure cell fails isDecimalString. A decimal comma (`^-?[0-9]+,[0-9]+$`) gets its own message ("decimal comma") and hint "use '.' as the decimal point".
- VALUE_MISSING: line, field; a required cell is empty.
- VALUE_INVALID: line, field; `type` not position|cash, `currency` not `^[A-Z]{3}$`, or a cell filled that the row type does not use.
- Reused: ROW_ACCOUNT_MISMATCH (ADR-0026, already in the CAP-006 seed).

## Dev tasks
The engineer may move a file or deviate, and records why.

T1. Reader: src/core/positions/csv.ts (new), test/core/positions/csv.test.ts (new).
- Types: `CsvCode` (the union of the codes above), `CsvProblem = { code: CsvCode; message: string; line: number; field?: string; hint?: string }` (the shape of the CAP-006 Problem without `file`), `CsvTable = { header: string[]; records: { line: number; fields: string[] }[] }`.
- `readCsv(bytes: Uint8Array): { ok: true; table: CsvTable } | { ok: false; errors: CsvProblem[] }`. Never throws on any input.
- Decoding: strip exactly one leading BOM (EF BB BF). Decode UTF-8 fatally, line by line on 0x0A (0x0A never occurs inside a multibyte sequence), so invalid UTF-8 names its line. Use TextDecoder with `fatal: true` and `ignoreBOM: true` so the BOM handling is explicit.
- Tokeniser: a single-pass state machine over code units (no backtracking regex), linear time. Comma separator. A field is quoted if its first character is `"`; `""` inside is one quote; CR, LF and commas inside quotes are kept verbatim. A record ends at LF or CRLF outside quotes; LF and CRLF may mix. One optional final line break.
- Line numbers: 1-based physical lines; a record's `line` is the line where it starts; a record with an embedded line break pushes the next record's line by that many.
- Syntax errors (unterminated quote, stray quote, text after a closing quote, lone CR) stop the read with one CSV_MALFORMED at that record's line. Field-count mismatches do not stop it: one CSV_MALFORMED per such record, all listed, message naming expected and found counts.
- Separator check: if the header record has exactly one field and it contains `;`, return only CSV_SEPARATOR_UNSUPPORTED, line 1.
- G/W/T (criterion 1): Given `account;type;isin;quantity\nA;position;X;1\n`, then ok false and errors is exactly [CSV_SEPARATOR_UNSUPPORTED, line 1], message contains `;`. The same with a leading BOM.
- G/W/T: Given a header with a BOM, then header[0] is `account`. Given two BOMs, then header[0] starts with U+FEFF (only one is stripped; T2 then refuses it as COLUMN_UNKNOWN).
- G/W/T: Given the same table with LF, with CRLF, with mixed endings, and with and without a final line break, then the tables are equal.
- G/W/T: Given `a,b\n"x,""y""\nz",2\nq,3\n`, then record 1 is [`x,"y"\nz`, `2`] on line 2 and record 2 is on line 4. A CRLF inside quotes stays CRLF.
- G/W/T: Given an unterminated quote opening on line 3, then exactly one CSV_MALFORMED, line 3. Given `ab"c` on line 2, then CSV_MALFORMED line 2. Given `"ab"c` on line 2, then CSV_MALFORMED line 2. Given a lone CR outside quotes on line 2, then CSV_MALFORMED line 2.
- G/W/T: Given a header of 4 columns and records with 3 fields on line 2 and 5 fields on line 5, then exactly 2 CSV_MALFORMED, lines 2 and 5. Given a blank line 3 between records, then CSV_MALFORMED line 3.
- G/W/T: Given 0 bytes, or a BOM alone, then CSV_MALFORMED line 1 (header row required).
- G/W/T: Given byte 0xFF on line 3, then CSV_MALFORMED line 3, and nothing throws.
- G/W/T (hostile, NFR-14): Given cells `=SUM(A1)`, `+1`, `-1`, `@x`, `=HYPERLINK("http://x")`, then each field is returned as exactly that string.
- G/W/T (hostile): a single quoted field of 1,000,000 characters reads back equal; 100,000 records read; a field of `"` plus 200,000 `""` pairs plus `"` reads as 200,000 quotes. Each finishes inside the default test timeout (no timing assertion).
- G/W/T (property, fast-check, 1000 runs): for any `fc.uint8Array()`, readCsv returns ok or errors and never throws; every error line is >= 1.

T2. Row validation: src/core/positions/rows.ts (new), test/core/positions/rows.test.ts (new).
- `CsvRow = { line: number; account: string; type: "position" | "cash"; currency: string; instrument?: string; isin?: string; symbol?: string; quantity?: string; cost_basis?: string; amount?: string }`. Figures stay strings; nothing passes through a number.
- `validateRows(table: CsvTable, expectedAccount: string): { ok: true; rows: CsvRow[] } | { ok: false; errors: CsvProblem[] }`. Never throws.
- Header (line 1): allowed names exactly `account`, `type`, `instrument`, `isin`, `symbol`, `quantity`, `cost_basis`, `currency`, `amount` (case-sensitive, no trimming). Other names: COLUMN_UNKNOWN. Repeats: COLUMN_DUPLICATE. Always required: account, type, currency (COLUMN_MISSING). With any header error, return the header errors only.
- Columns that depend on row types (COLUMN_MISSING, line 1, once each): quantity and cost_basis, and at least one of instrument/isin/symbol (field `instrument`, message names all three), when any row has type position; amount when any row has type cash.
- Cells, per row (an absent column reads as empty; no trimming):
  - account: empty gives VALUE_MISSING. Not byte-equal to expectedAccount gives ROW_ACCOUNT_MISMATCH, field account, one per row.
  - type: exactly `position` or `cash`, else VALUE_INVALID field type.
  - currency: empty gives VALUE_MISSING; not `^[A-Z]{3}$` gives VALUE_INVALID.
  - position: no non-empty identifier gives VALUE_MISSING field instrument. quantity and cost_basis: empty gives VALUE_MISSING; not isDecimalString gives DECIMAL_INVALID. A non-empty amount gives VALUE_INVALID field amount.
  - cash: amount empty gives VALUE_MISSING; not decimal gives DECIMAL_INVALID. A non-empty instrument, isin, symbol, quantity or cost_basis gives VALUE_INVALID on that field.
- Every failing row and field is listed. Errors sorted by line, then header column order (header errors first).
- G/W/T (criterion 2): Given a valid header and line 4 with quantity `"12,5"` (quoted, which is the only way the value `12,5` is one cell in a comma-separated file), then errors include {DECIMAL_INVALID, line 4, field quantity} and the message says decimal comma. Given the same line unquoted, then readCsv gives CSV_MALFORMED line 4 (field count), so the file still fails on line 4. Record this reading in the PR for QE.
- G/W/T (criterion 3): Given rows on lines 2-5 with accounts A, B, A, B and expected A, then errors is exactly [ROW_ACCOUNT_MISMATCH line 3 field account, ROW_ACCOUNT_MISMATCH line 5 field account].
- G/W/T: Given a bad quantity on line 2 and currency `eur` on line 6, then exactly 2 errors, line 2 then line 6 (every failing row listed, FEAT-003).
- G/W/T: Given a header without currency, then exactly [COLUMN_MISSING line 1 field currency]. Given `Quantity` in the header, then COLUMN_UNKNOWN field Quantity. Given `isin` twice, then COLUMN_DUPLICATE field isin. Given only cash rows and no quantity column, then valid. Given a position row and no quantity column, then COLUMN_MISSING field quantity, once.
- G/W/T: quantity ` 12.5` gives DECIMAL_INVALID (no trimming); `+5` and `=1+1` give DECIMAL_INVALID (never evaluated); `-5` and `0.000001` are kept as the strings "-5" and "0.000001".
- G/W/T (NFR-14): a symbol `=HYPERLINK("x")` comes back in CsvRow.symbol exactly.
- G/W/T: type `Position` gives VALUE_INVALID field type. A cash row with an isin gives VALUE_INVALID field isin. A position row with no identifier gives VALUE_MISSING field instrument.

T3. Round-trip property (criterion 4): test/helpers/csv-write.ts (new, test-only writer), property cases in test/core/positions/rows.test.ts.
- Writer: `writeCsv(header, rows, {bom, crlf, finalBreak, quoteAll})`. Quotes a field when it contains `,`, `"`, CR or LF, or when quoteAll; doubles inner quotes.
- Arbitraries: account = the expected account; type position or cash; identifiers drawn from strings with commas, quotes, LF, CRLF, leading `=` `+` `-` `@`, and astral characters, non-empty; figures drawn from the ADR-0002 pattern (sign, integer part without leading zeros, optional fraction); currency `[A-Z]{3}`; the header is a permutation of the columns the rows need; bom, crlf, finalBreak and quoteAll chosen by fast-check.
- G/W/T (criterion 4, numRuns 1000 stated in the test): Given any generated valid table, when written with writeCsv, read with readCsv and checked with validateRows, then ok is true and the rows deep-equal the generated rows (line numbers included, computed from the embedded line breaks).

## Gate
Workflow 05: lint, typecheck, unit (`npm test`, lines >= 80), build, check-licences, prettier on changed files, skip-integrity with N measured. `git diff 685848f -- package.json package-lock.json` is empty (no dependency, ADR-0001). No eslint-disable in src. Record results as observation notes (no gate stamp on this host).
Security/NFR: triggered. The reader is the trust boundary for untrusted broker files (ticket problem statement) and carries NFR-14 (formula cells as text). Ask Security/NFR to review the never-throws property, linear-time parsing on hostile input and the formula-cell handling.

## Scores (complexity rubric)
- F1 files touched = 1. 5 files: src/core/positions/csv.ts, src/core/positions/rows.ts, test/core/positions/csv.test.ts, test/core/positions/rows.test.ts, test/helpers/csv-write.ts.
- F2 spec completeness = 1. Files, changes and G/W/T are named. Tech Lead defaults, not design: the eight code names; refusing unknown and duplicate columns; refusing cells the row type does not use; the reading of criterion 2 (quoted `12,5`). No structural question is open (ADR-0001 fixes placement and approach).
- F3 risk surface = 2. Tags: security (parser of untrusted input at the trust boundary; NFR-14 formula cells; denial of service by hostile input); public interface (new error codes agents branch on once CAP-017 registers them).
- F4 novelty = 1. Precedents: refusal with a location in src/core/model/canonical.ts (CanonicalJsonError path), the decimal check in src/core/model/num.ts, fast-check properties at 1000 runs in test/core/model/canonical.test.ts. New mix: a tokeniser state machine. No new dependency.
- F5 test burden = 1. New unit and property tests in one layer; inline inputs, no fixture files, no child processes.
- F6 blast radius = 0. New module, 0 callers today (grep at 685848f); one planned caller, CAP-017.
- Sum = 6. Rule 5 (4-7) gives mid. Rule 7 (F3 = 2) gives at least mid. Not SPLIT_REQUIRED.

## Dropped (nobody asked)
- A CSV writer in src (the import stores the original bytes, CAP-017); the writer is test-only.
- Converting decimal commas or semicolon files (refused, never converted); tab or other separators get no own code (a tab header fails as COLUMN_UNKNOWN / COLUMN_MISSING).
- Trimming cells, case-insensitive headers.
- ISIN check-digit validation (an invalid ISIN fails to map in CAP-017, ROW_UNMAPPED).
- Sign and range rules on quantity, cost_basis and amount (ADR-0018 sets ranges for trade batches only); the reader checks the pattern only.
- A file size limit.
- ROW_DUPLICATE and identifier resolution (CAP-017, ADR-0026).
- The --account flag and FLAG_MISSING (CAP-017; this reader takes the expected account as an argument).
- The generic JSON shape (not M0, ADR-0006).
- Registering the new codes in src/core/codes.ts and docs/commands.md (CAP-017, which first emits them through the CLI after CAP-006).

## Floor (never cut)
- readCsv and validateRows never throw on any input; every refusal is a CsvProblem with a line.
- No cell is evaluated, altered or trimmed; formula-like cells come back as exact text (NFR-14).
- Figures stay decimal strings checked by isDecimalString; nothing goes through a number.
- Every failing row and field is listed, never only the first, apart from syntax errors after which the record boundaries are unknown.
- Line numbers are 1-based physical lines where the record starts.
- No runtime dependency added (ADR-0001); no clock, env, fs or network use in src/core/positions.
- Every criterion has an automated test, none skipped; the property runs 1000 cases.

## For other roles (not blocking dispatch)
- Architect: ratify or rename the eight codes (CSV_SEPARATOR_UNSUPPORTED, CSV_MALFORMED, COLUMN_MISSING, COLUMN_UNKNOWN, COLUMN_DUPLICATE, DECIMAL_INVALID, VALUE_MISSING, VALUE_INVALID) before CAP-017 registers them. Renaming is a one-line change per code while CAP-016 is unmerged or before CAP-017.
- BA/PM: CAP-017's scope could name "register the CAP-016 codes in the registry and docs/commands.md"; and whether an import may carry negative quantity, cost_basis or amount is unstated (the reader allows the sign).

Ticket stays in Ready for Dev. Next: the Orchestrator dispatches grugops-software-engineer-mid.
