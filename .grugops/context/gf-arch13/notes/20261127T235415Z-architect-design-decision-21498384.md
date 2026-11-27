---
id: 20261127T235415Z-architect-design-decision-21498384
kind: decision
by: architect-design
at: 2026-11-27T23:54:15.081Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - ADR-0018
  - ADR-0007
  - ADR-0006
  - ADR-0002
  - CAP-016
  - CAP-017
  - CAP-020
  - FEAT-003
  - EPIC-001
  - NFR-10
  - NFR-14
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md
supersedes: 
seal: sha256:de98b87f09c36d48cc2e48b765f3dc7f0af60b3f0edf4bd2d0fe4e2956a6ea1b
---

Architect/Design, gf-arch13: CAP-016 CSV codes and the sign of imported figures. This answers the CAP-016 Tech Lead plan (note 20261127T233525Z-tech-lead-decision-5ec8b811). It is recorded in ADR-0026 under the new sections "Codes of the generic CSV reader" and "Sign of imported figures" (gf-arch13). ADR-0018 decision 2 gains a gap fill (gf-arch13), and the ADR-0007 status line points to it.

1. Codes. All exit 2, each with `line`. CAP-017 adds `file`, the import file argument.
- Ratified as named: CSV_SEPARATOR_UNSUPPORTED (line 1), CSV_MALFORMED (record's start line), COLUMN_MISSING / COLUMN_UNKNOWN / COLUMN_DUPLICATE (line 1, field = column name), DECIMAL_INVALID, VALUE_MISSING and VALUE_INVALID (row line, field = column). Reused: ROW_ACCOUNT_MISMATCH.
- Field details: COLUMN_MISSING and VALUE_MISSING use field `instrument` for the identifier group. COLUMN_UNKNOWN uses the header name as written.
- ONE CODE ADDED: CSV_ENCODING_UNSUPPORTED, at the first line holding a non-UTF-8 byte sequence, with hint "export the file as UTF-8". It is checked over the whole file before tokenising. It replaces CSV_MALFORMED for invalid UTF-8. Why: the owner fixes it with an export setting, like the separator. Windows-1252 and UTF-16 exports are likely broker defaults. ADR-0026 already rejects one generic code where the hint differs.
- CSV stage order: encoding, then separator, then syntax.
- DECIMAL_INVALID, VALUE_MISSING and VALUE_INVALID are generic on purpose, and later inputs reuse them. ADR-0018 now says a quoted figure that fails the pattern is DECIMAL_INVALID and a figure out of range is VALUE_INVALID, with field entries[i].<field>. ADR-0018 named ranges but no code, so CAP-020 needs this.
- Rejected: ROW_ prefixes on the cell codes, and a separate VALUE_OUT_OF_RANGE code.

2. Sign rule (Architect default; BA/PM may change the zero-quantity part).
- quantity (position row) > 0: 0, 0.00, -0 and any negative give VALUE_INVALID, field quantity.
- cost_basis >= 0, written without a sign: a leading `-` gives VALUE_INVALID, field cost_basis.
- amount (cash row): any sign. A negative value gives warning CASH_NEGATIVE (exit 0, reused from ADR-0018), naming line, account and currency.
- Decided on the string, never through a number. Negative means a leading `-` and not zero. Zero means `^-?0(\.0+)?$`. The sign is checked only after the pattern passes.
- WHO ENFORCES: the reader's row validation (CAP-016), in the cells step, for quantity and cost_basis. CAP-017 emits the CASH_NEGATIVE warning in the dry run and apply.
- Why:
  - M0 has no shorts; ADR-0018 never stores a quantity <= 0.
  - A zero holding is refused, not dropped, because the reader never alters input.
  - A zero cost basis is real; a negative one has no M0 meaning.
  - Negative cash is a real broker figure, and ADR-0018 already warns for it.
- UNKNOWN - verify: whether the M0 brokers export closed positions at quantity 0.

3. Composition with SA-Q48 (previous note). When validateRows fails, it must also return the rows that passed the cells step. Then CAP-017 can resolve them in the same pass, and a cell fault on one line and an unmapped row on another are listed together. The exact function shape is the Tech Lead's call.

Follow-ups (not edited here):
- CAP-016 engineer / Tech Lead:
  - add CSV_ENCODING_UNSUPPORTED to the code union. The 0xFF case now expects CSV_ENCODING_UNSUPPORTED at line 3.
  - add the quantity and cost_basis sign checks. The plan's "-5 is kept as -5" G/W/T now holds for amount only; quantity "-5" gives VALUE_INVALID.
  - return the passing rows on failure.
  - The plan's "Dropped: sign and range rules" item is reversed for quantity and cost_basis.
- BA/PM:
  - CAP-016: add criteria for the sign rule and the encoding code.
  - CAP-017: register nine codes, add the CASH_NEGATIVE warning on a negative cash amount, and add the "cell fault plus unmapped row both listed" test.
  - CAP-020: DECIMAL_INVALID / VALUE_INVALID for batch figures.
