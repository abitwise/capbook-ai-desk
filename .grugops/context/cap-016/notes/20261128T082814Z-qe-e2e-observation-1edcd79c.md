---
id: 20261128T082814Z-qe-e2e-observation-1edcd79c
kind: observation
by: qe-e2e
at: 2026-11-28T08:28:14.675Z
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
seal: sha256:003f48fe356ce9b28701e29a807c16cb8e2a46aab5e79055eb313bbc5be41124
---

QE/E2E break attempts on the CAP-016 fix, and residual items. Probes are scratchpad scripts against dist built at 420725d and are not committed. None found a product defect.

Probes:
- NUL-free differential fuzz against an independent char-by-char reference tokeniser, with pieces heavy on LFs next to quotes: 200,000 cases, 0 mismatches, 0 throws.
- NUL placement property: a NUL inserted at a random point of random CSV punctuation. 100,000 cases, 0 failures. Each case gave exactly one CSV_ENCODING_UNSUPPORTED at the NUL's physical line, with the hint and no field.
- Scaling where countLf does the work, at 1.6, 3.2 and 6.4 MB. One line of quoted fields: 45, 68 and 153 ms. Quoted fields that each hold an LF: 46, 69 and 151 ms. `\n""` units in one quoted field (1.2, 2.4 and 4.8 MB): 14, 28 and 74 ms. Linear. A record after 1,000,000 LFs inside one quoted field gets line 1,000,003, which is correct.
- The NUL scan on 2,000,000 lines with a NUL on the last line: 143 ms, line 2,000,001 named.
- Type cell: empty, quoted empty, a space, a tab, a trailing space, upper case, the type column absent, and a short record fed directly to validateRows. All gave the codes ADR-0026 names (VALUE_MISSING only for an empty or absent cell). Detail is in the verdict note.

Residual items (not gaps against the plan or ADR-0026):
- R-a. The one message for both encoding faults is now "the file is not valid UTF-8 text". A file holding NUL is valid UTF-8 byte for byte, so the wording is loose for NUL alone. The re-plan allowed one message, and the message stays fixed printable ASCII. For the PR reviewer.
- R-b. A UTF-16 file without a BOM whose first line has no ASCII character, and so no 0x00 byte, could pass the encoding stage if its bytes happen to be valid UTF-8. Its LF (0A 00) still puts a NUL at the start of line 2, so a file of two or more lines is refused at line 2, not line 1. A one-line file of that kind is not refused. Measured: U+4141 U+4141 as UTF-16 LE reads as the header ["AAAA"], and the same text on two lines gives CSV_ENCODING_UNSUPPORTED line 2. This is contrived, because a real CSV header holds ASCII names, and validateRows would then refuse it as COLUMN_UNKNOWN. No action proposed.
- R-c. QE O1 / Security S5 is unchanged and was routed by the re-plan. A valid file over V8's maximum string length is reported as CSV_ENCODING_UNSUPPORTED line 1, and csv.ts line 172 stays uncovered. Routed to Security/NFR and CAP-017.
- R-d. Trace: ticket criteria still list 1-11. The NUL / BOM-less UTF-16 and empty-type cases have tests (csv.test.ts, rows.test.ts, csv-qe.test.ts, rows-qe.test.ts) but no numbered criterion. The re-plan asked BA/PM to add one, and that ask is still open.
- R-e. Security/NFR is next (triggered). S1 can be re-rated against the measurements above. S2-S8 and plan questions (a) and (b) are unchanged by the fix.
