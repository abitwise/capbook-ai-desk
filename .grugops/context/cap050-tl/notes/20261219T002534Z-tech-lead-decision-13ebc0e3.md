---
id: 20261219T002534Z-tech-lead-decision-13ebc0e3
kind: decision
by: tech-lead
at: 2026-12-19T00:25:34.350Z
verified_by: 
confidence: high
refs:
  - CAP-050
  - CAP-051
  - CAP-033
  - CAP-018
  - CAP-048
  - CAP-027
  - CAP-041
  - CAP-046
  - CAP-170
  - CAP-172
  - CAP-031
  - ADR-0007
  - ADR-0021
  - ADR-0025
  - ADR-0026
  - ADR-0030
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-15
  - 0f008624
  - 1730a133
  - cd8534e8
  - 4684d8d4
  - 0277a432
  - 33e40f32
supersedes: 
seal: sha256:adcd7a395cf2e38941eb5daf2623b574ee335ef922d51f5432c6ab7295b495e8
---

CAP-050 Tech Lead plan (task cap050-tl, 2026-12-19). Read at local `main` 83d6b336, CAP-041 at 182aa503, CAP-046 at 6b2f7e4c, CAP-170 at dc2fb38f, CAP-172 at f0bb7c54. Inputs: the ticket after its split, notes cd8534e8, 4684d8d4 and 0277a432, ADR-0007, 0012, 0021, 0025, 0026, 0030, 0032. No test was run. One scratch check: the import closures of the five calibration files.

## Go

**Senior, sum 8. Size M confirmed. One PR, no split.** It can start now from local `main`; it needs no unmerged code. No owner question, no Architect question, and no criterion or ADR change.

Adapter: `grugops-software-engineer-senior`.

| Factor | Score | Fact |
|---|---|---|
| F1 files | 2 | 11: 6 in `src/` (1 new), `docs/commands.md`, 4 new test files |
| F2 spec | 0 | Files, changes and cases are named below |
| F3 risk | 2 | Concurrency (criterion 13: a run closed while the command waits for the lock), book writes, public flag |
| F4 novelty | 1 | `storePack` in `src/core/run/commands.ts` is the precedent for the recorder; three commands sharing one dry-run path is new |
| F5 tests | 2 | Core, CLI and child-process layers |
| F6 blast | 1 | Three exported functions gain an optional argument (`src/cli/commands.ts` calls each, plus 9 test and helper files). CAP-018, 020, 033 and 048 build on the recorder |

8 is the lowest senior sum. Rule 7 (F3 = 2) alone would give mid.

## Dev tasks

**T1 `src/core/run/proposals.ts` (new), and export `checkedWrite` from `src/core/run/commands.ts`.** No import cycle: `run/commands.ts` reaches `policy/schema.ts`, never `policy/commands.ts` or `instruments/set.ts`.

```ts
export type ProposalItem =
  | { kind: "policy" | "instruments" | "positions"; bytes: Uint8Array }
  | { kind: "mapping"; bytes: Uint8Array; source: string };

/** The one place that builds an entry's id and path. */
export function proposalEntry(run: string, item: ProposalItem): ProposalEntry;

export function recordProposal(
  root: string, ctx: RunContext, run: string,
  build: () => { items: ProposalItem[] } | { errors: Errors; data: Record<string, unknown> },
  opts?: RunOptions,
):
  | { ok: true; proposals: ProposalEntry[]; warnings: Problem<WarningCode>[] }
  | { ok: false; errors: Errors; data: Record<string, unknown>; warnings: Problem<WarningCode>[] };
```

- **Entry.** `path` is `runs/<run>/proposals/<kind>-<id16>.yaml`, with `<id16>` the first 16 hex of the bytes' SHA-256. `id` is `sha256:<hex>`; for `mapping` it is `imports/mappings/<source>.yaml@sha256:<hex>` (ADR-0025), and only `mapping` has `source`.
- **Steps,** all inside the build of one `applyChangesOrUnchanged(root, { ...ctx, run }, ...)`:
  1. `readOpenRun(root, run, "run")`. A refusal returns its errors and `data`.
  2. `build()`. A refusal returns its errors and `data`.
  3. Drop each entry the manifest already holds, compared by `kind` and whole `id`. If none is left, return `unchanged`. This covers both an empty list (equal to the head) and a repeat.
  4. `checkedWrite` with the new entries at `MANIFEST_RESERVE`, then add each file. Leave out a file that already holds those bytes, as `storePack` does.
- **Return** the entries for all items, recorded now or earlier; `[]` for an empty list. Remove the writer's trailing `NO_CHANGE`; the command adds its own (T2).

**T2 a shared dry-run path, same file.** `dryRun(root, ctx, run | undefined, plan, items)`:
- No `run`: call `plan()` with no lock, as today, and return no `proposal` key.
- With `run`: call `recordProposal`, with `plan()` inside the build.
- It returns the plan, the writer's warnings, and what goes in `data`: nothing, `{ proposal: null }` or `{ proposal: <entry> }`.

The name and exact shape are the engineer's. What matters is one path for the three commands, not three copies.

**T3 `policy/commands.ts`, `instruments/set.ts`, `positions/import.ts`.** The options gain `run?: string`, for the dry run only. Do not pass the id in `ctx.run`: that field is for ids that passed the form check.

| Command | Bytes to record |
|---|---|
| `policy set` | `changes.get("policy.yaml")` |
| `instruments set` | `changes.get(INSTRUMENTS_FILE)`, never `unknowns.yaml` |
| `positions import` | `changes.get(p.file)`, never the raw CSV |

- **Trap:** for `policy set`, do not use `changes.get(p.file)`. It is absent when the version is already stored and only the head moves back. ADR-0006 says that case still records a proposal.
- Warning order: `LOCK_BROKEN`, the command's own, then `NO_CHANGE` last.
- Without `--run`, output stays byte-identical to today's.

**T4 `src/cli/commands.ts`**, the three specs:
- `options` gains `run: { type: "string" }`.
- `mutates` becomes "applies, or `--run` is given". The CLI then gives `PROFILE_DENIED` and skips the read scan. `gated` stays `applies`, so an approval on a dry run stays `APPROVAL_NOT_APPLICABLE`.
- **`--run` without `--dry-run` is refused:** one `FLAG_NOT_APPLICABLE`, `field: run`, `--run applies only to <command> --dry-run`, hint `add --dry-run to record a proposal, or leave out --run`. On `positions import` it comes after the existing checks. Today the flag is `FLAG_UNKNOWN`. Once the option exists, ignoring it would store a gated write with `run: null` and no word to the caller. CAP-051 removes this check.
- Text mode: one line `proposal: <path>`, or `proposal: none` for `null`, only when the key is present. For `policy set` it goes with `head:` and `file:`, above the empty line. The kit tells roles to run these commands without `--json` and to return the proposal path.

**T5 `docs/commands.md`.** The three sections: heading, what `--run` does, `data.proposal` in its three states (absent, `null`, object), the repeat, the refusals and the text line. Every "no lock and no write" and "the dry run writes nothing" gains "without `--run`". In the codes table: `FLAG_NOT_APPLICABLE` (add `instruments set`), `RUN_NOT_FOUND`, `RUN_NOT_OPEN` (drop "later CAP-050", keep CAP-033), `VERSION_TOO_LARGE`. No new code, so no count pin moves. `docs/privacy.md` already names proposals.

**T6 checks.** Lint, typecheck, build, then the T1 gate with the exclude list its selector prints, and the CI-mode check.

## Tests (Given/When/Then)

All light. No edit to `vitest.config.ts`.

**`test/core/run/proposals.test.ts`**
- Criterion 9 as written, both halves.
- Given a `mapping` proposal from `broker-x`, when the same bytes are recorded for `broker-y`, then there are 2 entries, 1 file, and the second ledger entry lists only the manifest.
- Given one recorded item, when it is recorded again with one new item, then 1 entry is added and both are returned.
- Given a file with other bytes at the proposal's path, then one `FILE_IMMUTABLE` and nothing written.
- Given a manifest over the limit (`opts.limits`), then one `VERSION_TOO_LARGE` and nothing written; `run abandon` still works.
- Given `../x`, `1-status` or an id with no run, then `RUN_NOT_FOUND`, `field: run`, and no path is built from a malformed id.

**`test/core/run/proposal-race.test.ts`** (criterion 13). Use the lock seam of `cap025-race-qe.test.ts`: `run abandon`, and in a second case a `run finish` that ends `failed` with reasons, completes just before the dry run takes the lock. Run it for all three commands. Then `RUN_NOT_OPEN`, the manifest as the close wrote it, no `proposals/` file, no later ledger entry. Show once that `readManifest` in place of `readOpenRun` turns it red.

**`test/cli/dry-run-proposal.test.ts`**
- Criteria 1, 3 to 8 and 10 to 12 as written. Run 3, 5, 6, 7 and 12 for all three commands, though the ticket names `policy set` in 12.
- Criterion 2, 3 of 3 forms, with the run closed before the apply (4684d8d4). Cases: a policy that omits its defaults; a policy already stored that is not the head; an instruments file that also changes `unknowns.yaml`; an import on a book with a head.
- Criterion 3: `warnings[]` is the same on the repeat as on the first run, with no `NO_CHANGE`.
- Criterion 4: `errors[]` and `data.unmapped[]` equal those of the same command without `--run`.
- `policy set --dry-run --instruments <draft> --run` on a book with no policy head, the setup order of ADR-0021.
- `--approval` with `--dry-run --run`: `APPROVAL_NOT_APPLICABLE`, nothing written.
- `--run` without `--dry-run`: the T4 refusal, nothing written. Mark it "until CAP-051".
- `--run=`: one `FLAG_VALUE_INVALID`.
- A broken lock: `LOCK_BROKEN` first.
- Text mode with a proposal, with `none`, and unchanged without `--run`.

**`test/cli/dry-run-proposal-determinism.test.ts`** (NFR-01). Copies of one book, one child each, under different `TZ`, locale and fake clock: the proposal file and `data.proposal` are equal for all three commands. Pass `--as-of` to the import, because its default depends on the zone. Use a fresh copy per child, or every child after the first only tests the repeat.

## For QE/E2E

- **E-050-1: no existing test needs an edit.** `test/cli/book.test.ts` calls `mutates` with `{}` and `{"dry-run": true}`, and both answers stay the same. I found this by reading, not by running. If an existing test fails, stop and report it as a new E-line.
- **E-050-2, look at:** the whole chain on one book (3 dry runs, a `PASS` through `addToRun` on the recorded ids, `run finish`); `doctor` clean after each record; a hand-changed proposal file refused by the next write.
- **E-050-3, memory (NFR-15).** The ticket does not list NFR-15, but `--run` adds one parsed file, the manifest, held while the import is planned. The margin looks wide: Security measured the largest import apply passing under a 1216 MiB heap, against the 1536 MiB limit (note 441193c1). Nobody has measured it with a manifest. **After the batch 54 gate,** the engineer runs one bounded probe outside the suite: the largest accepted import dry run with `--run` and a manifest near the reserve, under `--max-old-space-size=1536` and `timeout 300`. If it aborts, do the open-run check first, let that manifest go, and read it again after the plan, under the same lock. If it still aborts, it is an NFR-15 finding for the Architect. Record the figure either way.

## T1 estimate

**About 1600 to 1800 s on one core, `UNKNOWN - verify`, over the 1200 s target.** Batch 52's T2 took 2172 s, and its five calibration files 541 s. That leaves about 1630 s, plus my guess of 60 to 120 s for the new light tests, less about 93 s if CAP-152 lands first. No planned `src/` or `docs/` file is in a calibration file's import closure, checked at `main` and with the new selector on `grugops/batch-54`, so all five should stay out. Replay it on the final diff.

## Collisions

None blocks the start. Whoever merges second rebases.

| Ticket | Shared files | Overlap |
|---|---|---|
| CAP-041 (182aa503) | `src/cli/commands.ts`, `docs/commands.md`, `src/core/run/commands.ts` | Different lines. In the last file it changes one line in `startRun`; this ticket adds `export` to `checkedWrite`. This ticket does not touch `writer.ts` |
| CAP-046 (6b2f7e4c) | `src/cli/commands.ts`, `docs/commands.md` | Different commands; nearby rows of the codes table. It also edits `run/manifest.ts`, which this ticket leaves alone |
| CAP-170 (dc2fb38f) | `docs/commands.md` | One line, in `init` |
| CAP-172 (f0bb7c54) | `docs/commands.md` | One line, in `context` |
| CAP-031 (plan 33e40f32) | `src/cli/commands.ts`, `docs/commands.md` | A new command, new rows, and `verify` added to rows of reused codes |

## The recorder for later tickets

- **CAP-033:** adds one case to `ProposalItem` and `proposalEntry`: `artifact`, extension `md`, `id` = `<path>@sha256:<hex>` with the entry's own `path` (0277a432). It needs no other change here, since repeats compare whole ids.
- **CAP-018:** passes two items, and returns the second entry as `data.mapping_proposal`.
- **CAP-048:** `REVISION_LIMIT` goes between steps 3 and 4: new entries, their bytes and the manifest are all there, and a repeat or `NO_CHANGE` has already ended.
- **Still open, not for this ticket:** two sources with equal mapping bytes share one `<id16>`. The recorder keeps both entries, but `proposal:<id16>` then names two. CAP-018 and CAP-027 decide.

## What CAP-051 builds on top

Not scored yet. Build it after this ticket and CAP-041.
- **CLI:** delete the T4 refusal and pass `run` on the apply as well. Its "until CAP-051" test is replaced by CAP-051's criteria; QE approves that edit.
- **Group 2, in `onLocked` (`writer.ts`),** after the config read and before `headCheck`, only in mode `"write"` and only when `ctx.approval` is set. That leaves out `ledger adopt`, CAP-041's install mode and this ticket's recorder. With a run id: `readOpenRun`. Without: `listRuns` and `findOpenRun`, then `RUN_FLAG_REQUIRED`.
- **Group 6, in `writeBuilt`,** after `ctx.approval.items(changes)`: for each item, the last verdict with the same `kind` and content hash (the part after the last `@`, or the whole id) must be `PASS`. `NO_CHANGE` ends before it, as criterion 11 wants.
- **Two points for its plan:** `WriteResult` has no `data`, which `RUN_NOT_OPEN` needs for `data.run`; and the manifest should be read once for both groups.
- **Existing tests:** a search found no gated apply inside an open run other than `ledger adopt`. Confirm it in that plan.

## Choices to confirm at review

1. **A repeat gives no `NO_CHANGE`.** ADR-0021 says only "exit 0, the same `data.proposal`, no ledger entry". `context --run` does warn on its repeat. Here `NO_CHANGE` with `data.proposal: null` means "equal to the head, nothing to review", so a warning on a repeat could make an agent skip the gate. **If wrong:** one line in T1 and one assertion.
2. **The text line `proposal:`.** No criterion asks for it; the kit's roles need it. **If wrong:** drop the line.
3. **An import's `--as-of` may differ from the run's.** It is the statement date (ADR-0014); `AS_OF_MISMATCH` is for packs only (ADR-0032 decision 7). No check is added.

## Dropped

`--run` on an apply; a verdict check; `REVISION_LIMIT`; the `artifact` case; `data.mapping_proposal`; `--run` added to `retry_command` or `map_command` (callers append it, ADR-0007 cap-017-arch2); a new error code; a new heavy file.

## Floor

The open-run check inside the lock; the run id's form checked before any path is built; nothing written on any refusal; a recorded proposal never rewritten; no argument text in a message; synthetic data only.

## Next

- **Orchestrator:** copy the level, the sum and this note's id into the ticket (I was told not to edit it), move it to Ready for Dev, and dispatch `grugops-software-engineer-senior` when a development place is free. No test may run before the batch 54 gate ends.
- **Tech Lead:** CAP-051's plan, once this ticket's code is reviewed.
