---
id: 20261128T081900Z-software-engineer-observation-f5dee078
kind: observation
by: software-engineer
at: 2026-11-28T08:19:00.926Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - ADR-0026
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
  - test/core/positions/csv.test.ts
  - test/core/positions/rows.test.ts
  - test/core/positions/csv-qe.test.ts
  - test/core/positions/rows-qe.test.ts
supersedes: 
seal: sha256:a3d0a331e7834068ea42fd5bad88a93826c51a67234db33479e4dcbb036ddb6e
---

CAP-016 re-plan R1-R4 implemented (subtask cap-016-r2), per move note 20261128T003139Z-tech-lead-decision-88e76ec6 (confirmed in 20261128T081554Z-tech-lead-decision-c28e30f5). Branch grugops/ticket-to-pr-CAP-016, new head 420725d on top of 2fbba88. Not pushed, no PR, no merge. QE commits 4a2a4c5, 53ec025, 2fbba88 are untouched.

Commits
- 7c3d0a3 fix(positions): linear LF count and NUL refusal (R1, R2, R4 csv part)
- 420725d fix(positions): empty type cell is VALUE_MISSING (R3, R4 rows part)

What changed
- R1, src/core/positions/csv.ts: countLf is now a plain loop over [from, to) and reads nothing past `to`. Doc comment corrected. Nothing else in tokenise changed. csv-linear-qe.test.ts is unedited and passes: 131 ms (3.2 MB) and 69 ms (4.8 MB) against the 5 s default timeout.
- R2, csv.ts: the encoding stage fails when the decode throws or bytes.indexOf(0) !== -1. firstBadLine returns the first LF-split piece that holds a 0x00 byte or fails to decode. Same single error, no field, hint "export the file as UTF-8". The `return 1` fallback is unchanged (QE O1). The message is now the fixed ASCII text "the file is not valid UTF-8 text" (was "...UTF-8"), one message for both faults; no test pinned the old text. Stage order unchanged.
- R3, src/core/positions/rows.ts: an empty (or absent) type cell gives VALUE_MISSING field type; a non-empty type that is not exactly position or cash still gives VALUE_INVALID. The header stage still counts only valid types.

Tests added
- csv.test.ts, new describe "readCsv NUL and BOM-less UTF-16 (ADR-0026)", 8 tests: UTF-16 LE and BE without a BOM (line 1); NUL on line 3 of 4; NUL on line 2 then 0xFF on line 4 (line 2); 0xFF on line 2 then NUL on line 3 (line 2); NUL inside a quoted field opened on line 2 (line 3); ';' header with NUL on line 2 gives only the encoding error; C0, DEL, C1 and bidi characters stay cell text. Each asserts exactly one error, the hint, and no field. The fuzz property over fc.uint8Array is unchanged and green.
- rows.test.ts: empty type gives VALUE_MISSING and Position gives VALUE_INVALID; empty type plus empty currency gives [type, currency] in column order; empty type with no quantity column gives no COLUMN_MISSING quantity.

R4: edits to QE assertions that gf-arch14 reversed (decision 20261128T002146Z-architect-design-decision-17819b09). None weakened; QE re-checks them.
1. csv-qe.test.ts, "keeps NUL, a mid-file BOM and U+FFFE as text (valid UTF-8)": old expectation, header ["acc\u0000ount","b"] read as a table. New: the 0x00 byte is removed, header ["account","b"], renamed "keeps a mid-file BOM and U+FFFE as text (valid UTF-8)".
2. csv-qe.test.ts, differential property (1000 runs): "\u0000" stays among the pieces. Old: compared against the reference whatever the text. New: when the text holds U+0000, expects exactly [CSV_ENCODING_UNSUPPORTED at (LF count before the first U+0000) + 1]; otherwise the old comparison. The reference function is unchanged.
3. rows-qe.test.ts, "gives an empty type cell VALUE_INVALID (engineer choice)": old [VALUE_INVALID 2 type]; new [VALUE_MISSING 2 type], renamed "gives an empty type cell VALUE_MISSING (ADR-0026)".
Left alone as planned: csv-qe "refuses a BOM-less UTF-16 LE file ... (code open to the Architect)" (still passes; R2 pins the code in csv.test.ts), and the rows.test.ts echo test with U+0000 in a header name (it feeds validateRows a table directly).
Round-trip arbitraries (criterion 4): checked, none can draw U+0000. Identifiers use fc.string({maxLength:5}) (default unit is printable ASCII in fast-check 4.11) and fixed constants; the number and currency arbitraries use fixed alphabets. No change needed.

Deviations: none from the plan beyond the message text above.

Not checked: QE O1 / S5 (valid file over V8's maximum string length still reports CSV_ENCODING_UNSUPPORTED line 1) is unchanged and routes to Security/NFR and CAP-017. No timing assertion exists, so a quadratic regression is caught only by the 5 s timeout margin (about 0.1 s now, 18-40 s when quadratic). Rebase onto the final CAP-005 head is deferred and was not tried.
