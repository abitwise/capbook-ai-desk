---
id: 20261219T103436Z-software-engineer-observation-9c22f19e
kind: observation
by: software-engineer
at: 2026-12-19T10:34:36.506Z
verified_by: 
confidence: high
refs:
  - CAP-051
  - 47bef408
  - 2190c440
  - ADR-0021
  - ADR-0026
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:8cfdce9db61a83134555750486b7677faaba54d297beb4795373ac9933e965b3
---

**CAP-051 core half built** (T1, T2 and their tests), by plan 47bef408. The command half (T3 to T5 and `test/cli/run-gate.test.ts`) is not started.

**Head:** `239d631c387d637f445c47fcd06aee2b2e5d12a6`, 1 commit on a71d5ab4 (CAP-168), branch `grugops/ticket-to-pr-CAP-051`, worktree /tmp/capdesk-cap051. Not pushed, not merged, no board move. No line added by CAP-168 is changed.

**Files.** `src/core/run/gate.ts` (new: `checkRunState` for group 2, `checkVerdicts` for group 6), `src/core/book/writer.ts`, `test/core/book/writer-run-gate.test.ts` (new), `test/core/run/gate-race.test.ts` (new), `test/core/book/unknowns.test.ts` (E-051-1), `test/helpers/ledger-replay.ts` (`ungatedEntries`) and `test/helpers/ledger-replay-run.test.ts` (new).

## Criteria, at the core level only

The tests call the writer, not the CLI. Every criterion still needs its CLI test in the command half.

| Criterion | Core test (`writer-run-gate.test.ts` unless named) |
|---|---|
| 1, 2, 3 | "no verdict: exactly 1 error...", "PASS / PASS then FAIL: the last verdict decides" |
| 4 | "a PASS on another hash covers nothing" |
| 5, 6 | "a run is open and no run id...", "no run at all..." |
| 8 | "ledger adopt with a run open: written, run null" |
| 9, 10 | "the run state beats HEAD_MOVED and APPROVAL_REQUIRED; each of those beats VERDICT_REQUIRED" |
| 11 | "an unchanged build ends in group 5 with NO_CHANGE and no verdict" (exit code, approval text and manifest bytes wait for the CLI test) |
| 13 | `unknowns.test.ts` "criterion 21", in part: same bytes with and without a run |
| 14 | "an empty folder runs/... hides no open run" (3 folders, open then finished), "a ledgered latest manifest that does not parse" |

**Left whole for the command half:** 7, 12, 13 in its CLI form, the hand-edited manifest of 14, text mode, and the `data` of a refused apply in the CLI result. Until T3, the three commands refuse with the right code but drop the writer's `data`, so the output does not name the run or the items.

The race tests run a `run start`, a `run abandon` or a later `FAIL` just before the lock is taken.

## E-lines

**E-051-1, applied,** in `test/core/book/unknowns.test.ts`, "criterion 21". The assertions on `ok`, the entry's `run`, the equal bytes and the absent run id all stay.

| Before | After |
|---|---|
| `..., and hold no run id", () => {` | `..., and hold no run id", async () => {` |
| `const run = "run-2026-11-28-0001";` | `const run = ID;` (`0001-status`) |
| `const bytes = (r: string \| null) => {` and `const root = makeBook();` | `const bytes = async (r: string \| null, reviewed = "") => {` and `const root = await openBook();`, then: for `null`, `abandonRun(...)` with `expect(ended.ok).toBe(true)`; for a run id, `add(root, r, "verdicts", verdictOn(null, "PASS", [], [item]))` with `item = { kind: "instruments", id: reviewed }` |
| the comment "The writer's `run` is ... stays CAP-051's." | removed, it is out of date; a comment on the new set-up is added above `bytes` |
| `return read(root);` | `const master = readFileSync(path.join(root, "instruments.yaml"), "utf8");` and `return { unknowns: read(root), master: hashOf(master) };` |
| `const withRun = bytes(run);` | `const noRun = await bytes(null);` and `const { unknowns: withRun } = await bytes(run, noRun.master);` |
| `expect(bytes(null)).toBe(withRun);` | `expect(noRun.unknowns).toBe(withRun);` |

Two imports are added: `abandonRun`, and six names from `test/helpers/cap025.ts`.

**E-051-2, not applied:** its test is in CAP-050's code. **E-051-3:** holds for the light tests listed below; no other existing test needed an edit. Heavy files were not run.

## Deviations from the plan

1. `checkVerdicts` takes `run: string | null`, because the writer's `ctx.run` has that type. It is never null there.
2. `onLockedBook` and `writeBuilt` now take the whole `Locked` object, not three separate values, since a fourth was needed.
3. I put the ledger-replay helper in this half; it needs nothing from CAP-050. It does not check order, so a `PASS` revoked before the write still counts in it.

As the plan says, an approval that names no item passes group 6. No command can write one today.

## Checks, on core 3

- Typecheck, lint (`eslint .`), build, and prettier on the changed files: clean.
- The 41 tests of the two new gate files: 31 failed before the code, all pass after it.
- Five temporary mutations each turned tests red: both checks read before the lock (all 3 race tests and 1 more), `ledger adopt` not exempt, kind ignored, first `@` in place of the last, and verdicts before the path faults.
- Light tests of `test/core/{book,run,positions,instruments,policy}`, `test/core/codes.test.ts`, `test/helpers` and `test/lint`: 180 files, 6237 of 6237 passed.
- Light tests of `test/cli`: 127 files, 2040 of 2040 passed.

**Not checked:** heavy files, the other light folders, a T1 gate, the CI-mode check, macOS, and the E-051-5 memory probe. `docs/commands.md` does not describe the checks yet (T5). For Security: the mode test that exempts `ledger adopt`, and the item key in `gate.ts`.
