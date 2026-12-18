---
id: 20261218T125424Z-architect-design-decision-f10ac544
kind: decision
by: architect-design
at: 2026-12-18T12:54:24.598Z
verified_by: 
confidence: high
refs:
  - CAP-166
  - ADR-0010
  - ADR-0026
  - ADR-0032
  - 20261218T125137Z-tech-lead-decision-9360847d
supersedes: 
seal: sha256:365c1b82adeb055298492342aadb778a54b698c2700f3fec09a90bad2e56c0ff
---

CAP-166 criterion 9: the two ADR pointers to ADR-0032 decision 7 for `AS_OF_MISMATCH` are written. Insertions only (3 lines, 0 removed); no accepted sentence of either ADR is edited. Not committed (the Orchestrator commits on `grugops/planning`).

- `memory-bank/50-decisions/ADR-0010-block-inputs-and-status-pack-blocks.md`, line 15 (Status, after the cap030-arch pointer, blank line before it): a "Pointer (Architect/Design, subtask cap166-arch, 2026-12-18; CAP-166 criterion 9)" paragraph, in the style of the existing Status pointers. It says decision 7 reuses the "One as-of" code for `context --run` (exit 2, exactly one error, `field: as-of`, `data: {run, as_of}`, no pack built or stored), that message, hint and order are in decision 7, that CAP-166 registers the code and CAP-047 reuses it for this ADR's `verify` check, and "The text below is not edited."
- `memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md`, line 145: one row appended to the Decision code table (Refusal | Code | Commands | Detail), after the `VERSION_TOO_LARGE` row, marked "(cap166-arch, CAP-166 criterion 9)" as later rows are marked "(gf-arch22)" and "(gf-arch39)". Code cell `AS_OF_MISMATCH` (reused, ADR-0010 "One as-of"), the form of `CURRENCY_MISMATCH` (reused, ADR-0018). Detail points to ADR-0032 decision 7 and repeats only its place, field and data; message and hint are left in decision 7.

Checks:
- The table's intro says every code in it exits 2, leaves the book unchanged and goes into the registry and `docs/commands.md`. `AS_OF_MISMATCH` under decision 7 meets all three, so the row contradicts no accepted text. ADR-0026's refusal-order list names no exhaustive group 2, so nothing there conflicts.
- Criterion 9 asks for pointers only; nothing beyond them was needed.
- Choice: in ADR-0026 the pointer is a table row, because the criterion says "the ADR-0026 code table"; no Status pointer was added there. If QE wants a Status line too, it is one more insertion.
- Prettier reports both files as unformatted, but it reports the same at HEAD; no format gate reads memory-bank. No test or src file reads these ADRs (Tech Lead note 9360847d). No test or gate was run.

For QE: criterion 9 is met on `grugops/planning` once the Orchestrator commits these two files; they must reach `main` or the ticket branch before QE checks it.
