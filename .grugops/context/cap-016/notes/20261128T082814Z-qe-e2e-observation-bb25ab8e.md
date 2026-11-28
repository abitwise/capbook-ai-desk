---
id: 20261128T082814Z-qe-e2e-observation-bb25ab8e
kind: observation
by: qe-e2e
at: 2026-11-28T08:28:14.626Z
verified_by: 
confidence: high
refs:
  - CAP-016
  - ADR-0026
  - NFR-14
  - test/core/positions/csv-qe.test.ts
  - test/core/positions/rows-qe.test.ts
  - test/core/positions/csv-linear-qe.test.ts
supersedes: 
seal: sha256:1a740bc025460a72e4526f84ed0f7fb5cee95a42975feb3e1e7ac58a7bd73a1f
---

QE/E2E tests added for the CAP-016 re-review, on grugops/ticket-to-pr-CAP-016 (not pushed). Recorded as an observation because artifact-ref is refused on this host, which has no gate stamp.

Commit: 5946168 test(positions): CAP-016 QE re-review cases for NUL, UTF-16, LF count and empty type. It sits on top of the engineer head 420725d and changes no file under src/.

26 tests added (suite 551 -> 577), all green at 5946168:
- test/core/positions/csv-qe.test.ts
  - Tightened QE's own BOM-less UTF-16 LE case. It now expects exactly [CSV_ENCODING_UNSUPPORTED line 1], where it only checked ok false. The re-plan allowed this ("QE may tighten it at re-review"). This is the only line QE removed, and it was QE's own.
  - New describe "NUL refusal edges (ADR-0026)", 16 cases. Each asserts the exact result: one error with code, line, the hint "export the file as UTF-8", a printable-ASCII message and no field. The cases: NUL as the only byte, as the first byte, after a BOM, as the last byte with no LF, after the final LF, right after an LF, right before an LF, after a lone CR, in a CRLF file, on the same line as 0xFF; overlong C0 80; BOM-less UTF-16 LE and BE with CRLF; BOM-less UTF-16 LE with a `;` header; BOM-less UTF-16 LE that opens with an LF (line 2); BOM-less UTF-32 LE.
  - A property: a NUL inserted at any point of random CSV punctuation (including `;`, CR, a BOM and astral characters) gives exactly [CSV_ENCODING_UNSUPPORTED, physical line of the NUL]. 1000 runs.
  - A NUL-free differential property against the unchanged reference tokeniser, 1000 runs. Its pieces put LFs next to quotes (`"\n`, `\n"`, `""\n`, `\n\n`). Every run reaches the reference, which restores the full differential check that R4 edit 2 thinned.
- test/core/positions/csv-linear-qe.test.ts: one case. 1,600,000 `\n""` units in one quoted field (4.8 MB), with the next record's line expected at n + 3. The two existing cases are untouched.
- test/core/positions/rows-qe.test.ts:
  - Empty versus invalid type with position cells filled (quantity -5, amount 9), so only the type error may appear: quoted empty `""` gives VALUE_MISSING; one space, one tab, `position ` and `POSITION` give VALUE_INVALID. Each asserts the full result, with rows [].
  - An empty type next to ROW_ACCOUNT_MISMATCH and VALUE_INVALID currency, and a row with empty account, type and currency, all in header column order. The valid row between them is kept in rows.
  - An empty-type row beside a cash row with no amount column gives exactly [COLUMN_MISSING amount].

Mutation check, on a scratch copy outside the repository (no product file edited). Each mutant is killed by at least one QE test:
- NUL refusal removed: 23 failures.
- Per-line NUL check removed: 13.
- Pre-fix rows.ts: 6.
- Pre-fix countLf: 2, by timeout.
- countLf starting at from + 1: 5, including the new NUL-free property, which the original differential property misses.
- `<=` for `<` survives. It is an equivalent mutant, because the code unit at `to` is always a quote.
