---
id: 20261219T134209Z-qe-e2e-observation-7881bebb
kind: observation
by: qe-e2e
at: 2026-12-19T13:42:09.795Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 5dba5379d59359d2683922429033c6d7b447145f
  - 0b6f790992d7cc2603c17e0318b30a8c09cffb0c
  - 563cb765
  - b08acf5c
  - 1fe0c0a3
  - 607b6b6f
  - FR-05
  - NFR-01
  - NFR-07
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:b09adb224f3ce87795f583af42d582f01b364f9a351bed5966d4139d2084c102
---

QE: PASS

Commit: 5dba5379d59359d2683922429033c6d7b447145f (subject, against 836023dc)
QE head: 0b6f790992d7cc2603c17e0318b30a8c09cffb0c, branch `grugops/qe-CAP-028`, worktree /tmp/capdesk-cap028-qe. It adds one light file, `test/cli/cap028-qe.test.ts` (16 tests), and edits no existing line. Take it with the ticket.

No product fault found. One condition: `render-heap` has not run on this head, so criterion 10 rests on the run at bbe714ab until the batch gate runs it.

## Criteria
| Criterion | Result | Evidence |
|---|---|---|
| 1 to 6, 8 | met | The ticket's tests, and the built CLI on an empty and a full book |
| 7 | met | The ticket's tests. Also 14 book fields by 22 hostile values on the built CLI, stored file read: a separate CommonMark and table parser finds the harmless pack's structure in all 308 packs, with no live link or HTML |
| 9 | met | 7 kinds, 12 bad arguments each, under `strace`: `REF_MALFORMED`, and the same book files opened as for a control argument |
| 10 | met at bbe714ab, not rerun | Engineer's run, 6 of 6. The merge changed the write path that `context --run` uses (`writer.ts`, `ledger.ts`, `lock.ts`, new `write-all.ts`): small edits by reading, not measured |
| 11 | met | 6 more values, both roles, with and without `--run`. An empty value gets the CLI's own `FLAG_VALUE_INVALID` |
| 12 | met | Plan table; privacy text names digest and open unknowns |

## E-lines
- **E-028-1: approved.** One pinned sentence, changed as criterion 12 asks and equal to `docs/privacy.md`.
- **E-028-2: approved.** Against 836023dc only imports and the build of (a) were removed or moved. No existing assert or timeout changed.

## Built CLI
- **Empty and full book:** 64 of 64 checks: all workflows, text against JSON, `--profile readonly`, stored against printed, all 7 `show` kinds giving the pack's bytes, omitted records resolving at their listed size.
- **Damaged book:** 17 files by 9 kinds of damage (changed, not UTF-8, empty, gone, link, directory, FIFO, no permission, 20 MB), both roles with and without `--run`, and 7 `show` kinds. Every refusal has a documented code; no hang, `INTERNAL_ERROR`, owner text or partial pack. Without `--run` each refusal is one error. 64 of 3140 checks were red at first, all faults of my script (a path pattern that was too wide, and an "unchanged" snapshot older than a pack validly stored). With the script corrected, the four files concerned ran again: 705 of 705, with the same exits and codes.

## Mutants
61 in the changed code. The ticket's tests killed 50; the QE file kills 7 more. The gaps it closes:
- positions but no policy (the pack must not be refused);
- a subject beside a kit fault;
- a fault in each kit file, the preset's included;
- the rest of a record argument after its kind's name;
- the record of a fixed line once a digest is stored;
- a stored policy that breaks the schema.

Four live on, none needing a test: a larger read limit (the hash check gives the same error), the ledger read again on each lookup (same output), a ledgered deletion of a report (no command records one), and a byte-order mark dropped from a kit copy.

## For arch028: the inbox is lost with few unknowns too
Review item N1 says the 10-unknown limit protects the counts above 10. Measured on the built CLI, with digest and profile of equal size:

| Open unknowns | Whole inbox omitted, counts included, at (bytes each) |
|---|---|
| 2 | 2500 and 2600 |
| 5 | 2300 to 2600 |
| 10 | 2100 to 2600 |
| 11 | 2600 |

Sizes 2000 to 3200 in steps of 100. From 2700 the profile is omitted instead and the inbox fits. So it happens at ADR-0028's planned size with only 2 unknowns. No criterion fails.

## Runs (Node 26.15.1, not core 0)
- 48 light files at 5dba5379 (the new tests, `test/core/context`, CAP-026 CLI tests, `test/docs`, `test/lint`): 4448 of 4448, 0 skipped. Lines: `kit-copy.ts`, `roles/*`, `registry.ts` 100%, `texts.ts` 97.87% (the line for an unreadable report; the damage matrix reaches it).
- At the QE head, the new file with `test/docs` and `test/lint`: 3991 of 3991. Typecheck, and ESLint and Prettier on the new file: clean.

Not checked: the full suite, T1/T2, any heavy file (the routing leaves the suite lock alone), the CI-mode check, macOS. Security's review was still open when I wrote this.
