---
id: 20261206T200933Z-software-engineer-observation-4b0fd6e5
kind: observation
by: software-engineer
at: 2026-12-06T20:09:33.910Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-01
  - NFR-10
  - ADR-0007
  - ADR-0014
  - 8c06b4081623135b88150bbe7d73150a3e229587
  - 20261206T193411Z-architect-design-decision-0be47742
  - 20261206T192559Z-orchestrator-decision-e38bebcc
supersedes: 
seal: sha256:73d7039fca227c842a44f0f1b9a5df32cb81326a7a1147408573df2a017415c8
---

Artifact pointer, recorded as an observation because a scripted install has no gate stamp, so an artifact-ref is refused (Workflow 16 step 3, residual R-41-10).

Software Engineer (senior), subtask cap-017-r2, 2026-12-06. This is the CAP-017 fix round for QE gaps G-1 and G-2, built to Architect decision 0be47742. Branch grugops/ticket-to-pr-CAP-017 in worktree /tmp/capdesk-cap017. One new commit on 182f3d4, with no history rewritten. Not pushed, no PR, not merged.

## Candidate
- New candidate SHA: 8c06b4081623135b88150bbe7d73150a3e229587 (8c06b40 fix(CAP-017): exact-command argument form (G-1) and AMBIGUOUS_ID (G-2)).

## Changed
- src/core/positions/import.ts:
  - G-1: `importArgs` gives the file (with `./` before it when it starts with `-`), then `--account=<v>`, `[--source=<v>]` and `--as-of=<v>`. `map_command` carries one `--map=<kind>:<value>=<instrument-id>` argument.
  - G-2: `Reason` gains `AMBIGUOUS_ID`. In `resolveRows`, an `instrument` cell with 2 or more candidates gives AMBIGUOUS_ID first, and an entry decided by isin or symbol whose id is repeated gives AMBIGUOUS_ID before the agreement loop. `mapKind` gives null, and `hintFor` gives the fixed hint first.
  - Unchanged: add_command, shell.ts, the text-mode lines and errors[].file.
- docs/commands.md (`### positions import`): the new form with a sentence on `./` and `--flag=value`, five reason values, AMBIGUOUS_ID in the `map_command: null` condition, and the AMBIGUOUS_ID hint row.
- Tests. Every edited file is new on this branch, and no file present on main 43bc461 changed:
  - test/cli/positions-import.test.ts: the retry/map assertions use the new form. Criterion 23 now expects `'--account=A 1'` and one `--map=` argument. New G-1 round-trip cases for account `-A`, account `--dry-run`, file `-f.csv` and file `--`. Each retry command goes through /bin/sh, gets `--book` and `--json` added to the end, and runs again. The test checks the same codes and reasons, `./` added once (the second retry_command equals the first), the map_command argv, and a byte-identical book.
  - test/cli/positions-import-rules.test.ts: the case-h and 0-byte assertions use the new form. A new G-2 block covers a cell, an isin and a symbol on an unledgered twin ETF-WORLD entry. Each gives ROW_UNMAPPED AMBIGUOUS_ID, map_command null, the hint, OUT_OF_BAND_PENDING and an unchanged book. A row on a unique id still maps, and the apply is refused with no ROW_UNMAPPED and no `unmapped` key.
  - test/core/positions/import.test.ts: the map_command strings use the new form. New resolveRows cases cover AMBIGUOUS_ID (the cell, cell+isin, isin, symbol, and a symbol after an unknown isin), a unique id that maps, and a symbol shared by two entries with one repeated id staying AMBIGUOUS_SYMBOL. A new core dry run checks the three rows, null map_command, add_command, the hint and an unchanged book.

## Gate (Node 26, Linux, worktree tree equal to 8c06b40)
- build 0, typecheck 0, `npx eslint . --ignore-pattern '.claude/'` 0, licence check 0.
- Gate vitest run (CAP-099 form, guard reporter, json to the scratchpad): exit 0, 311 files, 8604/8604 passed, 0 failed. N = numPendingTests + numTodoTests = 0, with no guard line.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.
- `npm test` alone: exit 0, 8604/8604, 311 files.
