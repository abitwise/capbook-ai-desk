---
id: 20261219T121959Z-software-engineer-observation-b62223a7
kind: observation
by: software-engineer
at: 2026-12-19T12:19:59.675Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 47bef408
  - 9c22f19e
  - 1bc4551d
  - 5f4b88f7
  - 489342c0d8c20ed08136bed3b75df511d680e568
  - ADR-0021
  - ADR-0026
  - NFR-03
  - NFR-10
  - NFR-15
supersedes: 
seal: sha256:9fef0292e37e67f0e55a4fea78339491804ef967831f85271a2787bda2948615
---

**CAP-051 command half built** (T3, T4, T5, CLI tests), by plan 47bef408. All 14 criteria have a CLI test. **One task is open: the E-051-5 memory probe did not run**, because the batch 56 gate held the suite lock.

**Head:** `489342c0d8c20ed08136bed3b75df511d680e568`, branch `grugops/ticket-to-pr-CAP-051`, worktree /tmp/capdesk-cap051, clean. On top of 239d631c: merge 2e1e9906 (CAP-050 67b70c49, no conflict), then this commit. Not pushed, not merged elsewhere, no board move.

**Files in this commit:** `src/cli/commands.ts`, `src/core/policy/commands.ts`, `src/core/instruments/set.ts`, `src/core/positions/import.ts`, `docs/commands.md`, `test/cli/run-gate.test.ts` (new), `test/cli/dry-run-proposal.test.ts` (E-051-2).

## Criteria

All in `test/cli/run-gate.test.ts`. "All three" means `policy set`, `instruments set` and `positions import`. Each refusal compares every file, the ledger and HEAD.

| Criterion | Test |
|---|---|
| 1, 2, 3, 7 | "none refused, FAIL refused, PASS written", all three. Criterion 2 also on a book with no policy head |
| 4 | "a draft edited after the review needs a new verdict" |
| 5, 6, 10 | "refused while a run is open, with and without the approval; written with no run open", all three |
| 8 | "ledger adopt in an open run needs no --run and no verdict, and takes none" (`--run` on it stays `FLAG_UNKNOWN`) |
| 9 | "APPROVAL_REQUIRED alone, then VERDICT_REQUIRED alone" |
| 11, 12 | "a file equal to the head", 2 tests |
| 13 | "instruments set writes the same unknowns.yaml with and without --run" |
| 14 | 3 empty folders, a finished run under an empty folder, a hand-edited manifest |

Also there: `RUN_NOT_FOUND` and `RUN_NOT_OPEN` with `data.run` (all three); text mode (all three); the three commands in one run, then the NFR-03 replay helper and `doctor`, both clean; and F1 of 5f4b88f7, an import with another `--as-of` than the run's: recorded, its `PASS` covers that date's version only, then applied.

## E-lines

**E-051-2, applied** in `test/cli/dry-run-proposal.test.ts`. Before, this test and its comment; after, nothing (criteria 1 and 2 replace it):

```ts
  // Until CAP-051, which gives --run on the apply its meaning.
  it.each(FORMS)(
    "%s: --run without --dry-run is 1 FLAG_NOT_APPLICABLE",
    async (_name, f) => {
      const root = await openHeads();
      const argv = [...f.argv(put(f.fresh)), ...f.apply(root), ...APPROVAL];
      const body = await refused(root, ...argv, "--run", RUN);
      expect(body.errors).toEqual([
        {
          code: "FLAG_NOT_APPLICABLE",
          message: `--run applies only to ${f.name} --dry-run`,
          field: "run",
          hint: "add --dry-run to record a proposal, or leave out --run",
        },
      ]);
    },
  );
```

**E-051-1** was applied in the core half; its before and after text is in note 9c22f19e. **E-051-3 holds** for every light test that ran: no other existing test changed.

## Deviations

1. `docs/commands.md` describes both checks once, in a new section "Run checks" before "Proposals". The three command sections point to it.
2. The F1 case is in `run-gate.test.ts`, not in CAP-050's test file, because QE is adding tests there.

Text mode prints the `run:` line only for `RUN_FLAG_REQUIRED` and `VERDICT_REQUIRED`, as planned. For `RUN_NOT_FOUND` and `RUN_NOT_OPEN` the id is only in the JSON `data`.

## Checks (Node 26.15.1, cores 2 and 3)

- The new file before the code: 23 of 27 failed. One of those was my own wrong fixture date, since corrected. Now 27 of 27 pass.
- Every light test the branch diff from a71d5ab4 reaches, on this head: 281 files, 4694 of 4694 passed, 1431 s.
- Docs, codes and `test/core/run` tests with the final docs: passed. Typecheck, build, eslint and prettier on the changed code: clean.
- Five temporary mutations each turned tests red: the run id not passed on, the writer's `data` dropped (import), no text lines, `ledger adopt` not exempt, the first verdict winning.

## E-051-5 memory probe: not run, no figures

The lock was taken at 11:52 UTC by "orchestrator gate batch56" and still held at 12:19 UTC; I did not wait in a loop. The probe is prepared but has never been run, so it may need a fix. When the lock is free:

`cd /tmp/claude-1000/s/115087747462/scratchpad/cap051-dev2/probe && S=/tmp/claude-1000/s/115087747462/scratchpad/cap051-dev2 bash go.sh > out.txt 2>&1`

It takes and releases the lock itself, needs this head built in the worktree (it is), limits each node step to 300 s, and removes its fixtures. It adapts CAP-050's probe to the apply, at 1536 and 1280 MiB, without a run and with two manifests near the reserve: one of short strings (dropped before the build), and one full of verdict items. **The second is the case to watch:** the item map built from it is kept during the build, which the plan's "drops it before the build" does not cover.

Not checked: the probe, heavy files, the light files the diff does not reach, the T1 gate, the CI-mode check, macOS. For Security: the points in note 9c22f19e, plus the run id now going from argv to the writer (`applyRun` in `src/cli/commands.ts`).
