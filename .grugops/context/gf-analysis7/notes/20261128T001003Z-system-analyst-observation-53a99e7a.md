---
id: 20261128T001003Z-system-analyst-observation-53a99e7a
kind: observation
by: system-analyst
at: 2026-11-28T00:10:03.273Z
verified_by: 
confidence: high
refs:
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-005
  - FEAT-006
  - FEAT-008
  - EPIC-001
  - ADR-0005
  - ADR-0007
  - ADR-0018
  - ADR-0026
  - ADR-0002
  - CAP-012
  - CAP-016
  - CAP-017
  - CAP-020
  - CAP-025
  - CAP-041
  - CAP-048
  - CAP-051
  - memory-bank/plans/features/FEAT-001.md
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/features/FEAT-003.md
  - memory-bank/plans/features/FEAT-005.md
  - memory-bank/plans/features/FEAT-006.md
  - memory-bank/plans/features/FEAT-008.md
supersedes: 
seal: sha256:efb9cc6df6942d593e9ce992f20fa02dabd767835d9ca1822b5b896726bf35ed
---

M0 behavior map, gf-analysis7 (System Analyst): the gf-arch13 answers (ADR-0005, ADR-0026, ADR-0018, ADR-0007 status line) and the gf-plan7 BA/PM decisions are folded into the `## Behavior` sections of FEAT-001, FEAT-002, FEAT-003, FEAT-005, FEAT-006 and FEAT-008. Only `## Behavior` was edited; each section's header line names gf-analysis7. Tickets, ADRs, the board and src/ are untouched. Nothing committed. Rows point to the ADRs and do not restate them. ADR-0002 (Temporal) needs no FEAT change: it is a lint rule with no observable command behaviour (CAP-052).

FEAT-008 (ADR-0005 rule 2 and rule 7, ADR-0026, ADR-0007, all gf-arch13; SA-Q47 resolved)
- The single ADAPTER_TARGET_REFUSED row is replaced by the outcome rows: where the refusals sit (usage, NOT_A_BOOK, profile and lock, no 2a scan, config check, then the target check as the first command check of step 3); non-book target in this repository -> NOT_A_BOOK (CAP-041 1a); other non-book or missing -> NOT_A_BOOK; book with missing config -> CONFIG_INVALID, no field (CAP-041 7); valid-config book under a directory holding BOTH .grugops/ and .git (dir or worktree file) -> ADAPTER_TARGET_REFUSED, file = that directory, plus ancestor warnings (CAP-041 1b); same with invalid config -> CONFIG_INVALID only, no warning; .grugops/ without .git (the kit's ~/.grugops/) -> generated, exit 0 (CAP-041 6); home directory that is a git repo with the kit -> refused, accepted by the Architect; the AGENTS.md/CLAUDE.md warnings come whenever the walk runs and never after an earlier refusal. The full table stays in ADR-0005 Consequences.
- Install-order paragraph: "refuses a directory without config" now reads NOT_A_BOOK / CONFIG_INVALID.
- DISPATCH_REQUIRED row qualified "no run open"; new row: a run open gives RUN_OPEN only (CAP-025 criterion 8).

FEAT-001 (ADR-0026 "One failing check stops the command", gf-arch13; SA-Q48 resolved)
- Write path step 3 now names the six groups in order (config; run state; HEAD_MOVED; DISPATCH_REQUIRED then APPROVAL_REQUIRED; the change set; VERDICT_REQUIRED then REVISION_LIMIT once for every scope), with adapter generate's target check after the config check.
- The SA-Q48 open sentence is replaced by the rule: stop at the first failing check, which lists every fault it finds; what a check is; faults listed together (FLAG_MISSING, both head codes, NOTHING_TO_ADOPT, import rows).
- New rows: two step 3 faults -> only the first (HEAD_MOVED before APPROVAL_REQUIRED); invalid input with no approval -> APPROVAL_REQUIRED only, then the validation error (CAP-012 criterion 6); no approval and no PASS -> APPROVAL_REQUIRED only, then VERDICT_REQUIRED (CAP-051 criterion 9); one check with several faults lists all of them.

FEAT-005 (ADR-0026 gf-arch13)
- The row "second account's dry run made before the first account's apply, then applied after it" is now HEAD_MOVED only, not also VERDICT_REQUIRED.
- run start paragraph: config check, then RUN_OPEN, then DISPATCH_REQUIRED, first failure only.
- New rows: case (a) RUN_OPEN only, then DISPATCH_REQUIRED after abandon (CAP-025 criterion 8); case (b) import dry run at the (positions, account) limit with an unmapped row -> row errors and data.unmapped[], no REVISION_LIMIT; after the rows resolve, REVISION_LIMIT for each full scope (CAP-048 criterion 13); case (c) APPROVAL_REQUIRED only, then VERDICT_REQUIRED (CAP-051 criterion 9); no --run and no approval with a run open -> RUN_FLAG_REQUIRED only (CAP-051 criterion 10).

FEAT-002 (ADR-0026 gf-arch13)
- DISPATCH_REQUIRED row qualified (RUN_OPEN only with a run open). APPROVAL_REQUIRED row: the only error even with invalid input or no PASS (CAP-012 criterion 6, CAP-051 criterion 9).

FEAT-003 (ADR-0026 "The import's row check", "Codes of the generic CSV reader", "Sign of imported figures", ADR-0018 decision 2, all gf-arch13; BA/PM gf-plan7)
- Refused-import paragraph: the row check is one group 5 check with three stages (pointer to ADR-0026); every failing row is listed once the CSV and header stages pass; errors carry file; a row failing the cells step gets no ROW_UNMAPPED and no data.unmapped[] entry (CAP-017 criterion 13).
- New rows: cell fault on line 2 + unmapped row on line 5 listed together, exact order (CAP-017 13); a row with a malformed figure and an unknown ISIN gets only DECIMAL_INVALID; header faults all listed, no row checked.
- The "semicolon or decimal comma" row is split: CSV_SEPARATOR_UNSUPPORTED line 1; quoted decimal comma -> DECIMAL_INVALID with its own message; unquoted decimal comma -> CSV_MALFORMED field count (derived from RFC 4180 and the ADR-0026 table, marked as derived); CSV_ENCODING_UNSUPPORTED (first non-UTF-8 line, Windows-1252 line 3, UTF-16 LE line 1, BOM stripped; CAP-016 5, CAP-017 14); encoding -> separator -> syntax, first fault only (CAP-016 6).
- Sign rule rows (pointer to ADR-0026): quantity 0/0.00/-0/negative -> VALUE_INVALID, zero REFUSED not skipped (BA/PM gf-plan7; broker closed-position exports UNKNOWN - verify); cost_basis 0 accepted, leading '-' refused; '+5' -> DECIMAL_INVALID only; negative cash amount accepted with CASH_NEGATIVE warning on dry run and apply, none for 0 or -0 (CAP-017 15).
- Apply without --expect-head: now FLAG_MISSING field expect-head, two FLAG_MISSING with --account also missing (CAP-017 12, CAP-020 12); the gf-analysis6 BA/PM follow-up is closed. The approval row: APPROVAL_REQUIRED is group 4, after HEAD_MOVED, before the file's faults.
- Case (b) row near the REVISION_LIMIT rows.
- Trade batch: DECIMAL_INVALID / VALUE_INVALID rows with field entries[i].<field>, pattern before range (ADR-0018 decision 2 gf-arch13; CAP-020 11). New open row: SA-Q49.

FEAT-006 (ADR-0026 gf-arch13)
- New paragraph: submit's checks in the group order (run state; APPROVAL_REQUIRED; verify, ARTIFACT_DUPLICATE, SUPERSEDES_REQUIRED; VERDICT_REQUIRED and the proposal REVISION_LIMIT). New open sentence: SA-Q50.

No board move: no ticket sits in In Analysis for this subtask.
