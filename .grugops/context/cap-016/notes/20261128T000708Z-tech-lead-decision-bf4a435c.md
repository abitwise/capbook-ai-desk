---
id: 20261128T000708Z-tech-lead-decision-bf4a435c
kind: decision
by: tech-lead
at: 2026-11-28T00:07:08.173Z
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
  - ADR-0018
  - ADR-0026
  - NFR-10
  - NFR-14
  - memory-bank/plans/tickets/CAP-016.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
  - test/helpers/csv-write.ts
supersedes: 20261127T233525Z-tech-lead-decision-5ec8b811
seal: sha256:0964ec687d0926604ca3c12ae5afe83174fe5c0d984538c0c8db2fc2c772aefc
---

Tech Lead plan for CAP-016, amended (Workflow 04 step 2). Subtask cap-016-tl2. Supersedes 20261127T233525Z-tech-lead-decision-5ec8b811 and replaces it whole; read this note alone. Level: mid. Adapter: grugops-software-engineer-mid. Sum: 6 (F1 1, F2 1, F3 2, F4 1, F5 1, F6 0).

Folds in:
- Architect 20261127T235415Z-architect-design-decision-21498384 (gf-arch13). It ratifies the eight codes, adds CSV_ENCODING_UNSUPPORTED, sets the CSV stage order (encoding, then separator, then syntax) and the sign rule, and requires the rows that passed. Written in ADR-0026 under "Codes of the generic CSV reader", "Sign of imported figures" and "The import's row check".
- BA/PM 20261128T000222Z-ba-pm-decision-39470878 (gf-plan7): amend items 1-5, and criteria 4-11 in memory-bank/plans/tickets/CAP-016.md. Zero quantity is refused, not skipped.
- QE CAP-006 observation 20261128T000043Z-qe-e2e-observation-7027811d, N1/N2 (C1 and bidi characters echoed raw in --json). See "Echo of untrusted content".

## Base branch (decided)
- Cut `grugops/ticket-to-pr-CAP-016` from the current CAP-005 head `0224a22` (`grugops/ticket-to-pr-CAP-005`). 0224a22 = 685848f plus two QE test files (test/core/model/replan-qe.test.ts, test/lint/model-syntax-qe.test.ts). It carries CAP-001's toolchain (73c3bc8: fast-check ^4.11.0, the src/core lint tier) and `isDecimalString(s: unknown): boolean` in src/core/model/num.ts.
- Why this base is safe while both upstreams are Blocked waiting on the owner. Measured against the pending re-plans:
  - CAP-001 R1 (Security/NFR fix) edits eslint.config.js and adds lint tests only. It is a block for src/core/**/*.{js,mjs,cjs}.
  - CAP-005 is the R0'/R5/R6 re-plan in context cap-005. R0' rebases onto CAP-001 and touches eslint.config.js and test/lint/determinism.test.ts. R5 edits src/core/model/canonical.ts and its test. R6 changes only the `checkNumber` messages in src/core/model/num.ts and num.test.ts, and leaves `isDecimalString` alone.
  - CAP-016 edits none of those files. It only imports `isDecimalString`. Its five files are new.
- The rebase later is mechanical: `git rebase --onto <new CAP-005 head> 0224a22 grugops/ticket-to-pr-CAP-016`, then the full gate again. No conflicts are expected because no file is shared. The branch is not pushed, so the rewrite is safe.
- Floor for the base: CAP-016 does not edit eslint.config.js, src/core/model/*, test/lint/*, package.json, package-lock.json, tsconfig*.json or vitest.config.ts. If the engineer finds one of them must change, stop and record a failed-attempt, because the rebase is then no longer mechanical.
- Not on CAP-006. CAP-006 (a412cf8, Blocked on QE G1) touches src/cli, src/core/codes.ts, src/core/result.ts, src/core/model/date.ts, docs/commands.md, vitest.config.ts, test/helpers/build-dist.ts and test/helpers/fake-clock.mjs. None of these overlap with CAP-016's files (`git diff --name-only 0224a22 a412cf8`), so the two can run side by side and merge in either order.
- A human decides the PR base. Recommended: open the PR after CAP-005 lands, rebased on its final head.

## Measured facts (2026-11-28, git at 0224a22)
- num.ts line 52 holds the pattern `^-?(0|[1-9][0-9]*)(\.[0-9]+)?$`, and line 55 exports `isDecimalString`.
- eslint.config.js: coreGlobals bans Intl, fetch and the rest of the tier (a) list. `TextDecoder` is not banned. src/core/positions sits only in tier (a). Temporal is not used (ADR-0002 gf-arch13; CAP-052 will ban it).
- tsconfig lib es2024 with types node, so TextDecoder is typed. vitest includes test/**/*.test.ts, coverage src/**/*.ts with lines >= 80.
- src/core/positions does not exist. Callers today: 0. Planned consumer: CAP-017.

## Where the change reaches
- New module src/core/positions (ADR-0001, the ticket).
- Consumer CAP-017: maps each CsvProblem to the CAP-006 Problem (adds `file`), registers the nine codes in src/core/codes.ts and docs/commands.md, emits CASH_NEGATIVE, and resolves the passing rows in the same pass.
- No CLI, flag, config, export, package.json or src/index.ts change.

## Codes (ratified, ADR-0026 gf-arch13). Each error carries `line`; CAP-017 adds `file` and exit 2.
- CSV_ENCODING_UNSUPPORTED: line = first physical line holding a byte sequence that is not UTF-8; no field; hint "export the file as UTF-8".
- CSV_SEPARATOR_UNSUPPORTED: line 1; no field; hint "export with ',' as separator and '.' as decimal point".
- CSV_MALFORMED: line where the record starts; no field. Covers an unterminated quoted field, a `"` in an unquoted field, text after a closing quote, a lone CR outside quotes, a blank line, empty input (line 1), and a field count that differs from the header (expected and found counts in the message). Invalid UTF-8 is no longer CSV_MALFORMED.
- COLUMN_MISSING: line 1; field = the column, or `instrument` for the identifier group (message names instrument, isin and symbol); hint "add the column".
- COLUMN_UNKNOWN: line 1; field = header name as written; hint lists the nine names.
- COLUMN_DUPLICATE: line 1; field = column name.
- DECIMAL_INVALID: row line; field = column. A decimal comma (`^-?[0-9]+,[0-9]+$`) gets its own message, with hint "use '.' as the decimal point".
- VALUE_MISSING: row line; field = column, or `instrument` when a position row has no identifier.
- VALUE_INVALID: row line; field = column. Raised for a type not position|cash, a currency not `^[A-Z]{3}$`, a cell filled that the row type does not use, or the sign rule.
- ROW_ACCOUNT_MISMATCH (reused): row line; field account.

## Echo of untrusted content (QE CAP-006 N1/N2)
- CAP-016 is a library. It writes no stdout or stderr. Echo happens only once CAP-017 puts its problems and rows into a CLI result.
- Messages and hints never interpolate cell content, a header name or a byte. They are built only from fixed text, the nine allowed column names, line numbers and field counts. So every message and hint is printable ASCII (`^[\x20-\x7E]+$`), and that is tested (T1 and T2 cases, plus the fuzz property).
- The one error slot that carries untrusted content is COLUMN_UNKNOWN `field`, the header name as written. ADR-0026 mandates it, and an agent matches it against the header. COLUMN_MISSING and COLUMN_DUPLICATE fields always come from the nine allowed names. CsvRow values also carry cell content, by NFR-14 design.
- Control characters (C0, DEL, C1, bidi U+202E, U+2028/2029, NUL) in that field and in CsvRow values are kept exactly as written. The reader does not escape, strip, truncate or refuse them, because it never alters input (floor). Escaping belongs to the output layer, which already exists:
  - CAP-006 text mode escapes C0/C1 except tab and newline as \xNN (CAP-006 deviation 7, accepted by QE).
  - --json leaves C1, DEL and bidi raw (N1/N2). Fixing that changes canonical bytes (ADR-0002 rule 4, CAP-005's canonicalJson). That is for Security/NFR to rate and the Architect to decide, not CAP-016.
- QE rated N1 Medium "once commands echo book or CSV content (CAP-016 on)". CAP-016 makes that content available, and CAP-017 is the first command to echo it. CAP-016 neither waits on N1 nor adds a second escaping layer.

## Dev tasks
The engineer may move a file or deviate, and records why.

T1. Reader: src/core/positions/csv.ts (new), test/core/positions/csv.test.ts (new).
- Types:
  - `CsvCode`: union of the nine codes above, ROW_ACCOUNT_MISMATCH included, so one union serves T2.
  - `CsvProblem = { code: CsvCode; message: string; line: number; field?: string; hint?: string }`.
  - `CsvTable = { header: string[]; records: { line: number; fields: string[] }[] }`.
- `readCsv(bytes: Uint8Array): { ok: true; table: CsvTable } | { ok: false; errors: CsvProblem[] }`. Never throws.
- Stage 1, encoding, over the WHOLE input before anything else:
  - Split on 0x0A. 0x0A never occurs inside a valid multibyte sequence, so the first piece that fails is the line of the first invalid byte.
  - Validate each piece with `new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })`.
  - On the first failing piece, return exactly [CSV_ENCODING_UNSUPPORTED, line = piece index + 1, hint "export the file as UTF-8"] and stop.
  - Line is the physical line, also inside a quoted multi-line field.
  - Then decode the whole input and strip exactly one leading U+FEFF.
- Stage 2, separator, before syntax.
  - Tokenise only the first record (the header).
  - If it reads as exactly one field that contains `;`, return only [CSV_SEPARATOR_UNSUPPORTED, line 1].
  - Tech Lead default, for the Architect to confirm or reject: also return it when the header record has a syntax fault and its first physical line contains `;` and no `,`. A semicolon export with quoted names (`"account";"type"`) is not one RFC 4180 field. It should still get the export-setting hint, not CSV_MALFORMED.
- Stage 3, syntax.
  - A single-pass state machine over code units: no backtracking regex, linear time, slices or array join (no repeated string concatenation in a loop).
  - Comma separator. A field is quoted if its first character is `"`. Inside quotes, `""` is one quote, and CR, LF and commas are kept verbatim.
  - A record ends at LF or CRLF outside quotes. LF and CRLF may mix. One final line break is optional.
  - Line numbers are 1-based physical lines. A record's line is the line where it starts.
  - A syntax fault (unterminated quote, stray quote, text after a closing quote, lone CR, blank line) adds one CSV_MALFORMED at that record's line and stops.
  - A field-count mismatch does not stop. It adds one CSV_MALFORMED per record ("expected N fields, found M").
  - Errors are in line order. A file with count mismatches and then a syntax fault returns the counts found before the fault, then the fault.
  - Empty input, or a BOM alone, gives CSV_MALFORMED line 1.
  - A header with no data records is ok with records [].
- G/W/T (criterion 1): Given `account;type;isin;quantity\nA;position;X;1\n`, then the errors are exactly [CSV_SEPARATOR_UNSUPPORTED line 1], with a message naming `;`. The same holds with a leading BOM.
- G/W/T (criterion 5): Given lines 1, 2 and 4 valid and byte 0xFF on line 3, then exactly [CSV_ENCODING_UNSUPPORTED line 3, hint "export the file as UTF-8", no field], and nothing throws. Given FF FE then UTF-16 LE text, then exactly [CSV_ENCODING_UNSUPPORTED line 1].
- G/W/T (criterion 6): Given a `;` file with 0xFF on line 3, then exactly [CSV_ENCODING_UNSUPPORTED line 3] and no separator error. Given a valid UTF-8 `;` file with an unterminated quote opening on line 2, then exactly [CSV_SEPARATOR_UNSUPPORTED line 1] and no CSV_MALFORMED.
- G/W/T (encoding):
  - Given a truncated sequence C3 then 0A ending line 2, then line 2.
  - Given an overlong C0 AF, or a surrogate ED A0 80, on line 4, then line 4.
  - Given a quoted field opening on line 2 with 0xFF on physical line 3, then line 3.
  - Given 0xFF on line 3 and an unterminated quote on line 2, then only the encoding error.
- G/W/T (separator default):
  - Given `"account";"type";"currency"\n`, then exactly [CSV_SEPARATOR_UNSUPPORTED line 1].
  - Given `account,type;x,currency\n`, then no separator error; the table reads, and T2 later gives COLUMN_UNKNOWN `type;x`.
- G/W/T (BOM): Given a header with a BOM, then header[0] is `account`. Given two BOMs, then header[0] starts with U+FEFF.
- G/W/T (line endings): Given the same table with LF, with CRLF, with mixed endings, and with and without a final break, then the tables are equal.
- G/W/T (quotes): Given `a,b\n"x,""y""\nz",2\nq,3\n`, then record 1 is [`x,"y"\nz`, `2`] on line 2 and record 2 is on line 4. A CRLF inside quotes stays CRLF.
- G/W/T (syntax):
  - An unterminated quote opening on line 3 gives exactly one CSV_MALFORMED, line 3.
  - `ab"c` on line 2 gives line 2.
  - `"ab"c` on line 2 gives line 2.
  - A lone CR outside quotes on line 2 gives line 2.
  - A blank line 3 gives line 3.
  - 0 bytes, or a BOM alone, gives line 1.
- G/W/T (counts): Given a 4-column header with 3 fields on line 2 and 5 on line 5, then exactly 2 CSV_MALFORMED, lines 2 and 5. Given a count mismatch on line 2 and an unterminated quote on line 4, then exactly [line 2 count, line 4 syntax].
- G/W/T (NFR-14): cells `=SUM(A1)`, `+1`, `-1`, `@x` and `=HYPERLINK("http://x")` come back as exactly those strings.
- G/W/T (hostile):
  - One quoted field of 1,000,000 characters reads back equal.
  - 100,000 records read.
  - `"` plus 200,000 `""` pairs plus `"` reads as 200,000 quotes.
  - 1,000,000 bytes of 0x80 give CSV_ENCODING_UNSUPPORTED line 1.
  - Each finishes inside the default timeout (no timing assertion).
- G/W/T (property, fast-check, 1000 runs): for any `fc.uint8Array()`, readCsv never throws, and every error has line >= 1. Every message and hint matches `^[\x20-\x7E]+$`, and no CSV-stage error has a `field`.

T2. Row validation: src/core/positions/rows.ts (new), test/core/positions/rows.test.ts (new).
- `CsvRow = { line: number; account: string; type: "position" | "cash"; currency: string; instrument?: string; isin?: string; symbol?: string; quantity?: string; cost_basis?: string; amount?: string }`. Figures stay strings. A column absent from the header is an absent key. An empty cell in a column that is present is also absent; it never becomes "".
- `validateRows(table: CsvTable, expectedAccount: string): { ok: true; rows: CsvRow[] } | { ok: false; errors: CsvProblem[]; rows: CsvRow[] }`. Never throws.
  - On failure, `rows` holds every row that passed the cells step, in line order (ADR-0026, criterion 11).
  - On a header fault, `rows` is [].
  - One field name on both arms, so CAP-017 reads `rows` either way.
- Header stage (line 1), listing every fault and then stopping:
  - Allowed names are exactly account, type, instrument, isin, symbol, quantity, cost_basis, currency and amount. Case-sensitive, not trimmed.
  - Any other name gives COLUMN_UNKNOWN. A repeat gives COLUMN_DUPLICATE.
  - Always required: account, type, currency (COLUMN_MISSING).
  - Type-dependent, once each, counted only over rows whose type cell is exactly valid: quantity, cost_basis and an identifier when any row is a position row; amount when any row is a cash row.
- Cells step, per row. All of the row's cell faults are listed, and each cell gets at most one error.
  - account: empty gives VALUE_MISSING. Not byte-equal to expectedAccount gives ROW_ACCOUNT_MISMATCH, field account.
  - type: not exactly `position` or `cash` gives VALUE_INVALID field type. The row then gets only its account, type and currency checks (its type-dependent columns are unknown).
  - currency: empty gives VALUE_MISSING; not `^[A-Z]{3}$` gives VALUE_INVALID.
  - position row:
    - No non-empty identifier gives VALUE_MISSING field instrument.
    - quantity and cost_basis: empty gives VALUE_MISSING. Not isDecimalString gives DECIMAL_INVALID (decimal-comma message when it applies).
    - Only after the pattern passes, the sign rule on the string:
      - quantity that is zero (`^-?0(\.0+)?$`) or starts with `-` gives VALUE_INVALID, message "quantity must be greater than 0";
      - cost_basis that starts with `-` gives VALUE_INVALID, message "cost_basis must be 0 or greater, written without a sign".
    - A non-empty amount gives VALUE_INVALID field amount.
  - cash row:
    - amount: empty gives VALUE_MISSING; not decimal gives DECIMAL_INVALID. Any sign is accepted, kept as written, with no warning (CASH_NEGATIVE is CAP-017's).
    - A non-empty instrument, isin, symbol, quantity or cost_basis gives VALUE_INVALID on that field.
  - Nothing is converted through a number. No test converts a figure to decide its sign.
- Order: header errors first. Then by line, and within a line by header column order. The identifier-group VALUE_MISSING sorts at the first identifier column present.
- G/W/T (criterion 2): Given line 4 with the quoted quantity `"12,5"`, then the errors include {DECIMAL_INVALID, line 4, field quantity} with the decimal-comma message. The same line unquoted gives CSV_MALFORMED line 4 from readCsv (field count). Record this reading in the PR for QE.
- G/W/T (criterion 3): Given accounts A, B, A, B on lines 2-5 and expected A, then the errors are exactly [ROW_ACCOUNT_MISMATCH line 3, ROW_ACCOUNT_MISMATCH line 5], each with field account.
- G/W/T (criterion 7): Given quantity `0`, `0.00`, `-0` and `-5` on lines 2-5, then exactly 4 VALUE_INVALID field quantity, lines 2-5, each message "quantity must be greater than 0". Given `0.000001`, or `0.` then 400 zeros then `1`, then ok, and the exact string comes back.
- G/W/T (criterion 8): Given cost_basis `0`, `0.00`, `-0` and `-1.50` on lines 2-5, then exactly 2 VALUE_INVALID field cost_basis, lines 4 and 5. Rows 2 and 3 are in `rows`.
- G/W/T (criterion 9): Given cash amounts `-250.00`, `0` and `-0`, then ok, with each amount the exact string.
- G/W/T (criterion 10): Given the quoted quantity `"-1,5"` on line 2 and `+5` on line 3, then exactly 2 DECIMAL_INVALID field quantity, lines 2 and 3, and no VALUE_INVALID.
- G/W/T (criterion 11): Given expected A, line 3 with quantity `0`, line 5 with account B, and lines 2 and 4 valid, then ok false. The errors are exactly [VALUE_INVALID line 3 quantity, ROW_ACCOUNT_MISMATCH line 5 account]. `rows` deep-equals the rows of lines 2 and 4, with line and cells as written. Given a header with an unknown column, then the errors carry COLUMN_UNKNOWN and `rows` is [].
- G/W/T (every row listed): Given a bad quantity on line 2 and currency `eur` on line 6, then exactly 2 errors, line 2 then line 6. Given one row with quantity `x` and currency `eur`, then both errors on that line, in header column order.
- G/W/T (header):
  - No currency column gives exactly [COLUMN_MISSING line 1 currency].
  - `Quantity` gives COLUMN_UNKNOWN field `Quantity`.
  - `isin` twice gives COLUMN_DUPLICATE field isin.
  - Only cash rows and no quantity column: ok.
  - One position row and no quantity column: COLUMN_MISSING quantity, once.
  - A row with type `Position` and no quantity column: VALUE_INVALID type, and no COLUMN_MISSING quantity.
- G/W/T (no trimming, no evaluation): quantity ` 12.5`, `+5` and `=1+1` each give DECIMAL_INVALID. A symbol `=HYPERLINK("x")` comes back exact (NFR-14).
- G/W/T (cells the type does not use):
  - type `Position` gives VALUE_INVALID type.
  - A cash row with an isin gives VALUE_INVALID isin.
  - A position row with no identifier gives VALUE_MISSING instrument.
  - A position row with amount `1` gives VALUE_INVALID amount.
- G/W/T (echo, N1/N2): Given a header `account,type,currency,` followed by U+009B `31m` U+202E `evil` U+0000, then COLUMN_UNKNOWN has a field exactly equal to that name, and its message and hint match `^[\x20-\x7E]+$`. Given a symbol cell holding ESC, U+009B, U+202E and U+2028, then CsvRow.symbol is exactly that string. Every message and hint in rows.test.ts is printable ASCII (one shared assertion helper).

T3. Round-trip property (criterion 4): test/helpers/csv-write.ts (new, test-only writer), property cases in test/core/positions/rows.test.ts.
- Writer: `writeCsv(header, rows, { bom, crlf, finalBreak, quoteAll })`. It quotes a field that contains `,`, `"`, CR or LF, or every field when quoteAll, and doubles inner quotes.
- Arbitraries:
  - account = the expected account.
  - type position or cash.
  - Identifiers drawn from strings with commas, quotes, LF, CRLF, leading `=` `+` `-` `@`, and astral characters; non-empty.
  - currency `[A-Z]{3}`.
  - The header is a permutation of the columns the rows need. bom, crlf, finalBreak and quoteAll are drawn.
  - Sign rule (criterion 4):
    - quantity is an unsigned ADR-0002 decimal that is not zero;
    - cost_basis is an unsigned decimal, zero allowed;
    - amount is any decimal, `-` included and `-0` allowed.
- G/W/T (criterion 4, numRuns 1000 written in the test): Given any generated valid table, when it is written with writeCsv, read with readCsv and checked with validateRows, then ok is true and the rows deep-equal the generated rows, line numbers included (computed from the embedded line breaks).

## Gate
- Workflow 05: lint, typecheck, unit (`npm test`, lines >= 80), build, check-licences, prettier on changed files, and skip-integrity with N measured.
- `git diff 0224a22 -- package.json package-lock.json` is empty (no dependency, ADR-0001).
- `git diff --name-only 0224a22` lists exactly the five planned files, which proves the rebase stays mechanical.
- No eslint-disable in src.
- Record the results as observation notes (no gate stamp on this host).

## Security/NFR: triggered
- The reader is the trust boundary for untrusted broker files, and it carries NFR-14 (formula cells as text) and NFR-10 (stable code, line, field). Ask Security/NFR to review:
  - never-throws on arbitrary bytes;
  - linear time on hostile input (encoding pass, tokeniser, the 400-zero figure);
  - formula cells;
  - the echo policy above.
- Two questions for Security/NFR to rate, not for CAP-016 to fix:
  - (a) The COLUMN_UNKNOWN field echoes a header name of any length and content. Capping or escaping it changes the ADR-0026 "as written" contract, so that is the Architect's call.
  - (b) N1/N2 in --json reach owner-supplied CSV content once CAP-017 ships.

## Scores (complexity rubric)
- F1 files touched = 1. 5 files: src/core/positions/csv.ts, src/core/positions/rows.ts, test/core/positions/csv.test.ts, test/core/positions/rows.test.ts, test/helpers/csv-write.ts.
- F2 spec completeness = 1.
  - Files, changes and G/W/T are named for every criterion 1-11. The codes are now ratified.
  - Tech Lead defaults remain, so this is not 0:
    - the lenient separator case for a quoted semicolon header;
    - the order when count mismatches come before a syntax fault;
    - checks on a row whose type is invalid;
    - the `rows` field on both arms.
  - No structural question is open.
- F3 risk surface = 2.
  - Security: a parser of untrusted input at the trust boundary, NFR-14 formula cells, denial of service by hostile input, untrusted content echoed in COLUMN_UNKNOWN `field` and rows.
  - Public interface: nine codes agents branch on once CAP-017 registers them, and the passing-rows contract CAP-017 consumes.
- F4 novelty = 1.
  - Precedents: refusal with a location in src/core/model/canonical.ts (CanonicalJsonError path), the decimal check in src/core/model/num.ts, fast-check at 1000 runs in test/core/model/canonical.test.ts.
  - New mix: a tokeniser state machine plus a per-line encoding pass. No new dependency.
- F5 test burden = 1. New unit and property tests in one layer: inline inputs, no fixture files, no child processes.
- F6 blast radius = 0. New module with 0 callers today (no src/core/positions at 0224a22). One planned caller, CAP-017.
- Sum = 6. Rule 5 (4-7) gives mid, and rule 7 (F3 = 2) gives at least mid. Not SPLIT_REQUIRED. No level change from the first plan: the amendments add one code, one pre-pass, two cell checks and one return field, all inside the same five files.

## Dropped (nobody asked)
- A CSV writer in src (the writer is test-only).
- Converting decimal commas or semicolon files: refused, never converted.
- Tab or other separators: no own code.
- Trimming cells, and case-insensitive headers.
- ISIN check digits (CAP-017 ROW_UNMAPPED).
- Range rules beyond the ADR-0026 sign rule.
- A file size limit.
- Treating U+0000 or a BOM-less UTF-16 file as an encoding fault. Such a file is valid UTF-8 and fails later as COLUMN_*. Raised to the Architect below.
- Escaping, stripping or refusing control and bidi characters in cells or in the COLUMN_UNKNOWN field.
- ROW_DUPLICATE and identifier resolution (CAP-017).
- --account and FLAG_MISSING (CAP-017).
- CASH_NEGATIVE (CAP-017).
- Skipping zero-quantity rows (BA/PM gf-plan7: refused).
- Generic JSON.
- Registering codes in src/core/codes.ts and docs/commands.md, and adding `file` (CAP-017).
- Reversed from the first plan: "sign and range rules" is no longer dropped for quantity and cost_basis.

## Floor (never cut)
- readCsv and validateRows never throw on any input. Every refusal is a CsvProblem with line >= 1.
- The CSV stage order is encoding over the whole file, then separator, then syntax. The CSV stage stops at its first fault, apart from field-count records, which are all listed.
- No cell is evaluated, altered or trimmed. Formula-like and control-character content comes back as exact text (NFR-14).
- Figures stay decimal strings checked by isDecimalString. The sign is decided on the string, after the pattern, and never through a number.
- Every failing row and field is listed. The rows that passed come back on failure, and none come back on a header fault.
- Messages and hints never interpolate untrusted content and are printable ASCII.
- No runtime dependency. No clock, env, fs, network or Temporal in src/core/positions.
- No edit to the files the upstream fixes touch (see Base branch).
- Every criterion 1-11 has an automated test, none skipped. The property runs 1000 cases.

## For other roles (not blocking dispatch)
- Architect:
  - Confirm or reject the lenient separator default: a header record with a syntax fault whose first line has `;` and no `,`.
  - Optionally decide whether U+0000 in a file should be CSV_ENCODING_UNSUPPORTED, to catch BOM-less UTF-16. Today it is valid UTF-8 and fails as COLUMN_UNKNOWN with NUL-laden fields.
  - The COLUMN_UNKNOWN field cap or escape, if Security/NFR asks for one.
- Security/NFR: rate (a) and (b) above with the CAP-016 review. N1/N2 themselves belong to the CAP-006 and canonical output path.
- BA/PM: a header-only file is ok with rows [] at reader level. What an empty import means for the account is CAP-017's to state.

The ticket stays in Ready for Dev. Next: the Orchestrator dispatches grugops-software-engineer-mid on a branch cut from 0224a22.
