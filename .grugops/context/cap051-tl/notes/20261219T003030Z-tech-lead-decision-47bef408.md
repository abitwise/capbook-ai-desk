---
id: 20261219T003030Z-tech-lead-decision-47bef408
kind: decision
by: tech-lead
at: 2026-12-19T00:30:30.805Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - CAP-050
  - CAP-041
  - CAP-033
  - CAP-018
  - CAP-048
  - CAP-011
  - CAP-046
  - ADR-0012
  - ADR-0021
  - ADR-0024
  - ADR-0026
  - ADR-0030
  - NFR-03
  - NFR-10
  - NFR-15
  - bd21c3b8
  - 13ebc0e3
  - 4684d8d4
  - cd8534e8
supersedes: 
seal: sha256:7de660c0721bb6689f0a08033b8944c7e35b13d415ca881faec28fe50a3ec484
---

CAP-051 Tech Lead plan (task cap051-tl, 2026-12-19). Read at local `main` 83d6b336, CAP-041 at 182aa503, CAP-046 at 6b2f7e4c, CAP-170 at dc2fb38f, CAP-172 at f0bb7c54. Inputs: the ticket, notes 13ebc0e3, 4684d8d4 and cd8534e8, ADR-0012, 0021, 0024, 0026 and 0030. No test was run. Import closures were read with a small script.

## Go

**Senior, sum 9. One PR, no split. Size: M, not S** (BA/PM changes the field). The production change is small, but it touches 13 files, has 14 criteria and guards the owner gate. It needs a Security/NFR review.

No owner question, no Architect question, and no criterion or ADR change.

Adapter: `grugops-software-engineer-senior`.

| Factor | Score | Fact |
|---|---|---|
| F1 files | 2 | 13: 6 in `src/` (1 new), `docs/commands.md`, 3 new test files, 2 edited test files, and 1 test helper |
| F2 spec | 0 | Files, changes and cases are named below |
| F3 risk | 2 | Security (a hole here skips Compliance), concurrency (both checks must run under the lock), an edit to an existing test |
| F4 novelty | 1 | `readOpenRun`, `findOpenRun` and the writer's `headCheck` are the precedents; a refusal with `data` from the writer is new |
| F5 tests | 2 | Core, race and CLI layers |
| F6 blast | 2 | `writer.ts` is shared: every gated command gets the check, and CAP-018, 020, 033 and 048 rely on it |

## Definition of Ready

**Passes.** Problem, scope, 14 measurable criteria, NFR-03 and NFR-10, test notes and P1 are there. CAP-009, 010, 011, 012, 024 and 025 are Done. Nothing in the content is missing. The only wait is for code: CAP-041 and CAP-050.

Two behaviours have no criterion. The ADRs already decide them, so this plan tests them and asks for no new criterion:
- `--run` naming an unknown or closed run (ADR-0026 group 2);
- an approval that names two items (ADR-0021 decision 5). No command has two until CAP-018.

OI-033-2 stays in CAP-033, because CAP-051 should merge first.

## When it can start

| Part | Needs | From where |
|---|---|---|
| Core half: T1, T2 and their tests | CAP-041's `writer.ts` (onLocked with three modes). Nothing from CAP-050 | `main` once CAP-041 has landed |
| Command half: T3, T4, T5 and the CLI tests | CAP-050: the `run` option on the three specs, its "`--run` needs `--dry-run`" refusal, the recorder, and its `docs/commands.md` text | CAP-050's code |

**Yes, it can start beside CAP-050: do the core half first.** CAP-050 does not touch `writer.ts`, so the cost is one rebase with little conflict, and one development place.

- **Before CAP-041 lands,** the core half could also stack on 182aa503, which has passed its reviews. The cost is that a T1 gate against `main` would include CAP-041's diff.
- **Not recommended: the command half on CAP-050 before its code review passes.** Both change the same lines in `policy/commands.ts`, `instruments/set.ts`, `positions/import.ts` and `src/cli/commands.ts`, so each review fix there would be a conflict.
- Either way, run one T1 gate, on the final head after CAP-050 has merged. Merge order: CAP-041, CAP-050, CAP-051, then CAP-048.
- In Development is full (3 of 3), and CAP-050 takes the next free place.

## Dev tasks

**T1 `src/core/run/gate.ts` (new).** It imports only `run/manifest.ts` and types. It cannot go in `run/commands.ts`, which imports the writer. `manifest.ts` does not reach the writer, also with CAP-046, so there is no cycle.

```ts
/** The last verdict on each item, keyed by kind and content hash. */
export type ItemVerdicts = ReadonlyMap<string, "PASS" | "FAIL">;

/** Group 2. `verdicts: null` means no run is open, so none is needed. */
export function checkRunState(root: string, run: string | null):
  | { ok: true; verdicts: ItemVerdicts | null }
  | { ok: false; errors: Errors; data: Record<string, unknown> };

/** Group 6. */
export function checkVerdicts(
  run: string, verdicts: ItemVerdicts, items: readonly ApprovalItem[],
): { errors: Errors; data: Record<string, unknown> } | undefined;
```

- **With a run id:** `readOpenRun(root, run, "run")`. Build the map from `verdicts[].items`, where a later entry replaces an earlier one, and let the manifest go. So it is read once, and no manifest is held while the change set is built (NFR-15).
- **Without one:** `listRuns`, then `findOpenRun`. No second search. A fault in either is the only error.
- **The key** is the kind plus the part of the id after the last `@` (the whole id if there is none).
- **Trap: do not reuse `latestVerdict`.** It also matches by `artifact` path, so an old `PASS` on a path would cover new bytes (S25-2). Only `items` count here.

| Code | Message | Hint | `data` |
|---|---|---|---|
| `RUN_FLAG_REQUIRED`, `field: run` | `a run is open, so this write needs --run` | `` pass `--run <id>`, or `capdesk run abandon <id>` `` (ADR-0021's text, `<id>` literal) | `{run}`, the open run |
| `VERDICT_REQUIRED`, no `field` | `this write needs a PASS verdict in the run on every item it approves` | `record the change with --dry-run --run <id>, have Compliance review that proposal, then apply the same file` | `{run, items: [{kind, id, verdict}]}`: every item of the approval, in its order; `verdict` is `PASS`, `FAIL` or `none` |

Each is exactly one error. Ids go in `data`, as `RUN_OPEN` does.

**T2 `src/core/book/writer.ts`.**
- **Group 2, in `onLocked`:** after the config read and before `headCheck`, only when `mode === "write"` and `ctx.approval` is set. `ledger adopt` also sets `ctx.approval`, so the mode test is what exempts it. Install mode, the run commands, `prices set` and CAP-050's recorder have no approval.
- **Group 6, in `writeBuilt`:** after the approval's items are known and before `writeChangeSet`, only when there is a verdict map. `NO_CHANGE` has already ended.
- **Order:** `PATH_REFUSED` and `FILE_IMMUTABLE` belong to group 5 but are checked inside `writeChangeSet`. So when the verdict check refuses, call `checkChanges` first and return its faults if it has any. The normal path gets no second check.
- **`data`:** the refusal type gains an optional `data`. `RUN_NOT_FOUND`, `RUN_NOT_OPEN` and the two codes above need it.
- Update the comment on `WriteContext.run`: on a gated apply it is the id from `--run`, and group 2 checks it before anything uses it.

**T3 `policy/commands.ts`, `instruments/set.ts`, `positions/import.ts`.** On a refused apply, `data` is the plan's own, otherwise the writer's. Nothing else: all three already pass `ctx.run` to the writer.

**T4 `src/cli/commands.ts`,** the three specs:
- Delete CAP-050's refusal of `--run` without `--dry-run`.
- On an apply, put the id in `ctx.run`. On a dry run, leave CAP-050's path as it is, with `ctx.run` null.
- Text mode: the kit runs these commands without `--json`, so the refusal must name the run and the items there too. One shared function adds `  run: <id>` for both codes, and for `VERDICT_REQUIRED` one `  item: <kind> <id>, verdict: <v>` line per item, through `escapeValue`. Keep what each `refusalText` prints today.

**T5 `docs/commands.md`.** The three sections (`--run` on an apply, and the order of the checks), the "Book checks" paragraph on the guarded writer (group 2 before the approval, group 6 after the build, `ledger adopt` exempt), and the rows `RUN_FLAG_REQUIRED`, `VERDICT_REQUIRED`, `RUN_NOT_FOUND`, `RUN_NOT_OPEN` and `FLAG_NOT_APPLICABLE` (undo CAP-050's addition). All codes are registered, so no count pin moves.

**T6 checks.** Lint, typecheck, build, then the T1 gate with the exclude list its selector prints, and the CI-mode check.

## Tests (Given/When/Then)

All light. No edit to `vitest.config.ts`. Each refusal compares every file hash, the ledger and git HEAD, and finds no lock left.

**`test/core/book/writer-run-gate.test.ts`** (the core half; `applyChanges` with `ctx.run` and an approval)
- Given no verdict, a `PASS`, a `PASS` then a `FAIL`, or a `FAIL` then a `PASS`, then `none` refused, written, `FAIL` refused, written.
- Given a `PASS` on the same hash under another kind, or with another hash, then `none`.
- Given a `PASS` whose item id is `<path>@sha256:<hex>`, then it covers an item with that hash and another path.
- Given a verdict that names only an `artifact` path, then it covers nothing.
- Given two items and a `PASS` on one, then 1 error that lists both, `PASS` and `none`. Given a `PASS` on each in two verdicts, then it is written.
- Given `../x`, an id with no run, or a finished, failed or abandoned run, then `RUN_NOT_FOUND` or `RUN_NOT_OPEN`, `field: run`, `data.run`, and the build never runs.
- Order: the run check beats `HEAD_MOVED` and `APPROVAL_REQUIRED`; a pending edit and a config fault beat the run check; `PATH_REFUSED` beats `VERDICT_REQUIRED`.
- An ungated write with a run open, with and without a run id, is unchanged.
- A ledgered but unreadable latest manifest, and a `runs/` that cannot be listed (the seam of `run-seams.test.ts`): 1 `FILE_MODIFIED`.

**`test/core/run/gate-race.test.ts`** (the lock seam of `cap025-race-qe.test.ts`). Just before the apply takes the lock:
- a `run start` completes: `RUN_FLAG_REQUIRED`;
- a `run abandon` completes: `RUN_NOT_OPEN`;
- a `FAIL` is recorded over the `PASS`: `VERDICT_REQUIRED`.

Show once that a check made before the lock turns these red.

**`test/cli/run-gate.test.ts`**
- Criteria 1 to 14 as written. Proposals come from the real dry run with `--run`, verdicts from `addToRun`.
- Criteria 1, 2 and 5 for all three commands, though the ticket names `policy set`. Criterion 7 also without the `PASS`.
- Criterion 2: the ledger entry has `run` R and the approval.
- Criterion 14: all three empty folders, the finished run under an empty folder, and the hand-edited manifest (refused by the scan).
- Text mode for both codes, and a successful apply's text with `--run` equal to the text without it.
- `--run` on `ledger adopt` stays `FLAG_UNKNOWN`.

**`test/helpers/ledger-replay.ts`:** one function that lists each gated entry with a run id and no `PASS` on one of its hashes in that run's manifest (the ticket's test note, for CAP-037 and CAP-038), with one clean and one planted case.

## For QE/E2E

- **E-051-1: `test/core/book/unknowns.test.ts`, "criterion 21", must change its set-up.** It applies `instruments set` with the made-up run id `run-2026-11-28-0001`, which is now `RUN_NOT_FOUND`. **This corrects note 13ebc0e3,** whose search looked only for open runs.
  - New set-up, so that both books reach the same `seq` and it needs nothing from CAP-050. Book 1 (run null): `run start`, `run abandon`, apply. Book 2 (run id): `run start`, a `PASS` through `addToRun` on the hash of book 1's new `instruments.yaml`, apply.
  - All of its assertions stay, with the real run id. Nothing is loosened.
- **E-051-2:** CAP-050's "until CAP-051" test for `--run` without `--dry-run` is removed. Criteria 1 and 2 replace it.
- **E-051-3: no other existing test should need an edit.** I searched for gated applies beside a run on `main` and on the branches of CAP-041, 046, 170 and 172. The others found are `ledger adopt`, or apply before the run starts. This is from reading, not from a run, and CAP-050's tests do not exist yet. If another test fails, stop and report it as a new E-line.
- **E-051-4, look at:** the ADR-0021 setup order on one book (dry runs, a `PASS`, applies, `run finish`), `doctor` clean at the end; an `instruments set` between an import's dry run and its apply; a second apply of the same file (`NO_CHANGE`).
- **E-051-5, memory (NFR-15).** A gated apply now reads one manifest, at most 16 MiB, and drops it before the build. **When no gate holds the suite lock,** repeat CAP-050's E-050-3 probe on the apply: the largest import, a manifest near the reserve, `--max-old-space-size=1536`, `timeout 300`. Record the figure. An abort is an NFR-15 finding for the Architect.
- **For Security:** the mode test that exempts `ledger adopt`; the key, which ignores paths; both checks under the lock. An approval that names no item would pass group 6; no command can write with one today.

## T1 estimate

**About 1800 to 2050 s on one core, `UNKNOWN - verify`, over the 1200 s target.** Batch 53's T2 took 2363 s. Four calibration files (525 s there) should stay out. The fifth, `parse-work-p4b-children.test.ts` (26 s), runs, because it reaches `writer.ts`. The rest of the range is my guess for the new tests of CAP-041, 046, 050 and this ticket, less about 93 s if CAP-152 lands. Replay the selector on the final diff.

## Collisions

| Ticket | Shared files | Overlap |
|---|---|---|
| CAP-041 (182aa503) | `writer.ts`, `src/cli/commands.ts`, `docs/commands.md` | Real in `onLocked`: build on top of it |
| CAP-050 (not built) | The three command files, `src/cli/commands.ts`, `docs/commands.md` | Real: the command half comes after it |
| CAP-046, CAP-031 | `src/cli/commands.ts`, `docs/commands.md` | Other commands, nearby rows |
| CAP-170, CAP-172 | `docs/commands.md` | One line each, elsewhere |
| CAP-168, CAP-171, CAP-174 | Probably `writer.ts` or the lock | Not planned against. Whoever merges second rebases |
| CAP-033 | `src/cli/commands.ts`, `docs/commands.md` | Gets both checks from the writer with no extra wiring; its tests that apply in a run need a `PASS` first |

## Choices to confirm at review

1. **`data.items` lists every item, the passed ones too.** ADR-0021 says the error "names each item with its latest verdict". **If wrong:** one filter.
2. **The text lines `run:` and `item:`.** No criterion asks for them; without them a text-mode refusal names neither the run nor the item. **If wrong:** drop one function.
3. **The messages and the `VERDICT_REQUIRED` hint** are mine. ADR-0021 fixes only the codes, the exit and the `RUN_FLAG_REQUIRED` hint.

## Dropped

A verdict check on ungated writes; a check that the item is a recorded proposal (CAP-033 does that when a verdict is submitted); `REVISION_LIMIT` (CAP-048); the `artifact submit` case (OI-033-2); a run's pinned profile (a `readonly` run cannot be started today); a way to switch the check off; a new code; a new heavy file.

## Floor

Both checks under the lock and before any byte is written; the run id's form checked before any path is built; a fault in finding the run refuses and is never read as "no run"; only `ledger adopt` is exempt; no argument text in a message; synthetic data only.

## Next

- **Orchestrator:** copy the level, the sum and this note's id into the ticket (I was told not to edit it). When CAP-041 is on `main` and a place is free after CAP-050's, dispatch `grugops-software-engineer-senior` for the core half; the command half follows CAP-050's code review. Route a Security/NFR review with the code review.
- **BA/PM:** size S to M.
- **QE/E2E:** approve E-051-1 and E-051-2 in a note.
