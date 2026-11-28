---
id: 20261128T001321Z-software-engineer-observation-4103c6c2
kind: observation
by: software-engineer
at: 2026-11-28T00:13:21.599Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - ADR-0026
  - ADR-0002
  - NFR-10
  - NFR-14
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
  - test/core/positions/csv.test.ts
  - test/core/positions/rows.test.ts
  - test/helpers/csv-write.ts
supersedes: 
seal: sha256:b8493f91cc71a813b6c000496af70bcd520e9cbede4e3407146a46b8724dbd7e
---

CAP-016 implemented per Tech Lead plan 20261128T000708Z-tech-lead-decision-bf4a435c (T1-T3). Not pushed, no PR, no merge.

Branch: grugops/ticket-to-pr-CAP-016, cut from 0224a22 (CAP-005 head). Head: 0d5541a. Worktree: .claude/worktrees/agent-a23b799a6bdbdb468.
Commits (on 0224a22):
- 0f4b2e9 feat(positions): CAP-016 strict RFC 4180 CSV reader
- 0d5541a feat(positions): CAP-016 generic row validation with the sign rule
Files (the diff of names against 0224a22 lists exactly these five; the package.json and package-lock.json diff is empty):
- src/core/positions/csv.ts (new): readCsv, CsvCode (10 codes), CsvProblem, CsvTable
- src/core/positions/rows.ts (new): validateRows, CsvRow, RowsResult
- test/core/positions/csv.test.ts (new): 39 tests
- test/core/positions/rows.test.ts (new): 39 tests, incl. the criterion 4 round trip, numRuns 1000
- test/helpers/csv-write.ts (new): test-only writer writeCsv(header, rows, {bom, crlf, finalBreak, quoteAll})

How each Tech Lead default was implemented:
- Stage order: encoding over the whole file (one fatal TextDecoder pass; on failure, split at 0x0A and name the first failing piece's physical line), then separator on a limit-1 tokenisation of the header, then a full single-pass tokeniser (indexOf for quotes, no backtracking regex, parts.join). Exactly one BOM stripped after decoding.
- Lenient separator default: when the header record has a syntax fault and the first physical line holds ';' and no ',', CSV_SEPARATOR_UNSUPPORTED (so "account";"type" is refused as a separator fault). Pending Architect confirmation, as the plan says.
- Count mismatches: every record listed; a later syntax fault is appended after the counts found before it. A header fault returns only that fault.
- Sign rule: on the string, after isDecimalString. quantity: ZERO /^-?0(\.0+)?$/ or a leading '-' gives VALUE_INVALID "quantity must be greater than 0". cost_basis: a leading '-' gives VALUE_INVALID. amount: any sign, kept exact, no warning. No number conversion anywhere.
- validateRows returns {ok, rows, errors?}: rows is on both arms. On failure it holds the rows that passed the cells step, in line order; on a header fault it is []. Errors per row are sorted by header column order (the identifier-group VALUE_MISSING sorts at the first identifier column present).
- A row whose type cell is invalid gets only the account, type and currency checks; the header stage counts only rows with an exactly valid type.
- Echo policy: every message and hint is fixed ASCII text (line numbers and counts only), asserted by a shared helper and by the fuzz properties. Only COLUMN_UNKNOWN.field (header name) and CsvRow values carry cell text, kept exact (tested with ESC, U+009B, U+202E, U+2028, NUL).
- Floor: no throw (fuzz over arbitrary bytes and over CSV punctuation, 1000 runs each); no new dependency; no clock, env, fs, network or Temporal; no eslint-disable; no skipped test.

Deviations and small choices (the plan left them open):
- An empty `type` cell gives VALUE_INVALID field type (plan: "not exactly position or cash"), not VALUE_MISSING.
- COLUMN_DUPLICATE is listed once per repeated name (isin three times gives one error); COLUMN_UNKNOWN is listed once per occurrence.
- Header error order: COLUMN_UNKNOWN and COLUMN_DUPLICATE in header order, then COLUMN_MISSING in the order account, type, currency, instrument-group, quantity, cost_basis, amount.
- Criterion 2 is read as the quoted cell "12,5" (tested); the unquoted form is CSV_MALFORMED line 4 from readCsv (field count), also tested. Record this reading in the PR for QE.
- A header name with the wrong case (Quantity) lists COLUMN_UNKNOWN and, when position rows exist, also COLUMN_MISSING quantity (every header fault is listed).
- The type `InstanceType<typeof TextDecoder>` is used because @types/node (no DOM lib) exposes TextDecoder only as a value.

Not checked: linear time was exercised only at 1,000,000 characters, 100,000 records and 200,000 quote pairs, with no timing assertion; the header-name echo (no cap) is left to Security/NFR and the Architect; the Architect has not yet confirmed the lenient separator default; CAP-017 integration is untested (no consumer yet).
