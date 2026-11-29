---
id: 20261129T101335Z-architect-design-decision-54528164
kind: decision
by: architect-design
at: 2026-11-29T10:13:35.449Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - ADR-0005
  - ADR-0004
  - CAP-008
  - CAP-007
  - CAP-041
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0005-adapter-output-location.md
supersedes: 
seal: sha256:3b864ff01b3034bb221ee996a70f0b1873d1c9c16a86036332edb9491cb32bf1
---

Architect/Design, subtask gf-arch26, Part B (CAP-008 readings), 2026-11-29. Answers Tech Lead note 20261129T000235Z-tech-lead-decision-6bcd448b, "Readings recorded", items R1 and R2. Both confirmed; R2 gains two clauses. R3 to R5 were not asked and are not ruled.

## ADR lines added (each marked "(gf-arch26)")
- memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md: Status amendment paragraph, and one bullet under step 2 of "Where `NOT_A_BOOK` sits in the refusal order": "Two forms of the book check (CAP-008 R1, confirmed)".
- memory-bank/50-decisions/ADR-0005-adapter-output-location.md: Status amendment paragraph, and one bullet under rule 5's install.json line: "The `install.json` shape doctor reads (CAP-008 R2, confirmed)".

## R1: confirmed
- doctor's book check is the ADR-0026 existence form: lstat of `<dir>/.capdesk/ledger.jsonl` succeeds, any type, dangling link included. ADR-0004 gf-arch24 item 2 (its line "`.capdesk/ledger.jsonl` must be a regular file reached through a real `.capdesk/` directory. Otherwise it is CHAIN_BROKEN with file and no line") is then reachable. Every other command uses CAP-007 H1 (`.capdesk` a real directory and the ledger a regular file, by lstat). In both forms the book root may be a symlink; a failure is NOT_A_BOOK, same message and hint.
- Consistent with ADR-0004 gf-arch24 item 3a ("The book check (ADR-0026: the file exists) does not change") and its follow-up line "doctor reports both as CHAIN_BROKEN".
- Stated in the line: doctor's lstat passes through a symlinked `.capdesk` as a path component and reads only metadata there, never bytes. If the link target holds no ledger, the result is NOT_A_BOOK.

## R2: confirmed, with two clauses taken from the ledger's files rule (ADR-0004 rule 3 item, "sorted by path with byCodeUnit, and holds no path twice")
- JSON object; `files` an array, possibly empty, sorted by `path` with byCodeUnit, no path twice; each item exactly `{path, sha256}`, path a string, sha256 64 lowercase hex, no prefix. No other top-level key is checked by doctor; CAP-041 names the kit version, core version and harness keys and writes exactly this files shape. Not JSON, not an object, or misshapen files gives INSTALL_DRIFT naming `.capdesk/install.json`.

## Open questions
- Tech Lead (CAP-008): the two added clauses (sort order and no duplicate path) each need one T5 case giving INSTALL_DRIFT naming `.capdesk/install.json`. If you prefer to leave them out of CAP-008, say so and the line is narrowed; nothing else depends on them yet (CAP-041 is not planned).
- BA/PM: none for R1 (criterion 14 and the T7 FIFO test stand as planned). R2 binds CAP-041's writer to the files shape above.
- Security/NFR (CAP-007 R1 re-check): doctor intentionally uses the existence form; ADR-0026 now says so.
