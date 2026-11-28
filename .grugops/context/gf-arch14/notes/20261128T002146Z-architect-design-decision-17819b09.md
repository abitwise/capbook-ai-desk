---
id: 20261128T002146Z-architect-design-decision-17819b09
kind: decision
by: architect-design
at: 2026-11-28T00:21:46.592Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - ADR-0018
  - CAP-016
  - CAP-017
  - FEAT-003
  - EPIC-001
  - NFR-10
  - NFR-14
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - src/core/positions/csv.ts
  - src/core/positions/rows.ts
supersedes: 
seal: sha256:abca2db03adeaccaf4205d11a2e174d047dee1185b42d0ca6138ebdd4424a9a9
---

Architect/Design, gf-arch14: the CAP-016 Tech Lead defaults, and NUL bytes. This answers the "For other roles: Architect" items of the amended CAP-016 plan (context cap-016, note 20261128T000708Z-tech-lead-decision-bf4a435c). ADR-0026 is amended in place, marked "(gf-arch14)", with the history kept: the CSV code table rows (CSV_ENCODING_UNSUPPORTED, CSV_SEPARATOR_UNSUPPORTED, VALUE_MISSING), the import's row check stages, a ratification bullet, Alternatives and Consequences.

Ratified as built (engineer note 20261128T001321Z-software-engineer-observation-4103c6c2, branch grugops/ticket-to-pr-CAP-016 at 0d5541a):
1. Separator. CSV_SEPARATOR_UNSUPPORTED also applies when the header record has a syntax fault and the first physical line (after the BOM) holds ';' and no ','. Example: "account";"type";"currency". It cannot misfire on a comma file, because a header with no ',' names at most one column, and no valid import has one column.
2. Field counts before a syntax fault. The field-count records found before a syntax fault are listed, then the fault, in line order, and the stage stops. Records after the fault are not read.
3. Invalid type. A row whose type is invalid gets only its account, type and currency checks. The header stage counts only rows with a valid type when it decides the type-dependent COLUMN_MISSING faults. ADR-0018 decision 4 uses the same rule for a batch entry with an unknown action.
4. `rows` on both arms. This is the Tech Lead's call (the function shape). No objection.

Changed (both are small, and both reach the branch now in review):
5. NUL. A 0x00 byte is CSV_ENCODING_UNSUPPORTED. The line is the first physical line holding either an invalid UTF-8 sequence or a NUL byte, checked in the same encoding pass.
   - Why: a UTF-16 file without a BOM is valid UTF-8 byte for byte. It would fail as COLUMN_UNKNOWN with NUL-laden header names, and the owner would get no export hint. Broker text CSVs hold no NUL byte, and RFC 4180 text data excludes control characters.
   - Only NUL is refused. Other control characters stay cell values, kept as written (NFR-14), and escaping them is the output layer's job. The CAP-006 N1/N2 question is not decided here.
   - The plan's "Dropped: U+0000 / BOM-less UTF-16" item is reversed.
6. Empty type. An empty `type` cell is VALUE_MISSING field type, not VALUE_INVALID.
   - Why: it matches empty account and currency cells and a batch entry with no action (ADR-0018 gf-arch14). VALUE_MISSING means "fill it in", and VALUE_INVALID means "correct it".
   - The engineer's recorded deviation (empty type gives VALUE_INVALID) is reversed. The row still gets only its account, type and currency checks.

Test cases for CAP-016 (ADR-0026 Consequences gf-arch14):
- UTF-16 LE without a BOM gives CSV_ENCODING_UNSUPPORTED line 1.
- UTF-16 BE without a BOM gives line 1.
- A UTF-8 file with one NUL byte on line 3 gives line 3.
- 0xFF on line 4 and NUL on line 2 gives line 2.
- An empty type cell gives VALUE_MISSING field type.
- The fuzz property holds unchanged: never throws, line >= 1, messages and hints in printable ASCII.

Not decided here: a cap on, or escaping of, the COLUMN_UNKNOWN field. It waits on Security/NFR's CAP-016 rating, as the plan says.

Follow-ups (not edited here):
- CAP-016 engineer or QE (the ticket is In Review): add the NUL check and the empty-type change, with the cases above. Both stay inside csv.ts and rows.ts and their tests, so the five-file scope and the mechanical rebase hold.
- BA/PM: add a CAP-016 criterion for NUL / BOM-less UTF-16 and for an empty type cell. CAP-017's code list is unchanged.
- System Analyst: in FEAT-003, the encoding row gains "NUL byte / UTF-16 without a BOM: CSV_ENCODING_UNSUPPORTED at its first line", and the separator row gains the quoted-semicolon case.
