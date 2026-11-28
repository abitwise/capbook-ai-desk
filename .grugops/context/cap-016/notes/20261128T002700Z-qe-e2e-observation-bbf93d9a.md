---
id: 20261128T002700Z-qe-e2e-observation-bbf93d9a
kind: observation
by: qe-e2e
at: 2026-11-28T00:27:00.237Z
verified_by: 
confidence: medium
refs:
  - CAP-016
  - CAP-017
  - ADR-0026
  - NFR-10
  - NFR-14
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
supersedes: 
seal: sha256:1a4cf68b467dc8f5caf3818f0206fdecadb9275ac9a48d5c4452028ccc940776
---

QE/E2E hand-off to Security/NFR for CAP-016. The review is triggered by the plan (the trust boundary for untrusted broker files, NFR-14, NFR-10). These are items to rate, not QE gaps, except S1, which is Gap 1.

- S1. DoS by quadratic tokenising. A 4.8 MB single-line file takes about 40 s. Cause and failing test are in the QE verdict note (Gap 1, countLf). Rate it again after the fix; the fix is expected to be linear (about 0.1 s measured on a patched scratch copy).
- S2. COLUMN_UNKNOWN field echo, uncapped (plan question a). The field carries the header name as written, of any length and content. Tested: 100,000 characters come back whole, and C0, C1, DEL, U+202E, U+2028/2029 and NUL are kept raw. Messages and hints stay fixed printable ASCII; fuzzed with 0 violations. Capping or escaping changes the ADR-0026 "as written" contract, so that is the Architect's call.
- S3. N1/N2: --json leaves C1, DEL and bidi raw. Once CAP-017 echoes COLUMN_UNKNOWN.field and CsvRow values, owner-supplied CSV content reaches stdout (plan question b).
- S4. Unbounded error list. A file of n short records whose field count differs gives n CSV_MALFORMED objects: measured 2,000,000 errors from a 4 MB input in 580 ms. The plan requires that every such record is listed. Rate the memory and output amplification, and whether CAP-017 should cap its output.
- S5. No input size limit (dropped by the plan). Above V8's maximum string length (536,870,888 code units), a valid UTF-8 file is misreported as CSV_ENCODING_UNSUPPORTED line 1 (QE observation O1), never thrown. The file read and any size cap belong to CAP-017.
- S6. BOM-less UTF-16 LE, and NUL. Both are valid UTF-8, so they pass the encoding stage. They fail later as CSV_MALFORMED (field count) or COLUMN_UNKNOWN with NUL-laden fields, not with the "export as UTF-8" hint. The Architect has this as an optional question.
- S7. Never throws: evidence is 1000-run properties over arbitrary bytes and CSV punctuation (engineer), plus a 300,000-case differential fuzz and a 200,000-case validateRows fuzz (QE), all with 0 throws. Throws are prevented by the code shape too: no recursion, no spread push of an unbounded array, Map and Set only for header lookup (no object-key pollution), and figure regexes that cannot backtrack (10,000,000-digit figure in 15 ms or less).
- S8. NFR-14 formula cells: =, +, -, @ and =HYPERLINK(...) come back as exact text, and no figure goes through a number (static check in rows-qe.test.ts).
