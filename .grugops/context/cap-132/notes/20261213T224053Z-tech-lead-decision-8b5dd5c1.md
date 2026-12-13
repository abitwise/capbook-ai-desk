---
id: 20261213T224053Z-tech-lead-decision-8b5dd5c1
kind: decision
by: tech-lead
at: 2026-12-13T22:40:53.955Z
verified_by: 
confidence: high
refs:
  - CAP-132
  - G-1
  - R-132-3
  - R-132-4
  - ADR-0004
  - ADR-0001
  - gf-arch72
  - CAP-129
  - 20261213T223040Z-orchestrator-decision-d6b5bc86
  - 20261213T223130Z-orchestrator-decision-4e367a7d
  - 20261213T222830Z-orchestrator-observation-de47744d
  - ready-tl-triage
supersedes: 
seal: sha256:f9bca29f8e0e33d11fc2e4b700bab6062fdfc04fc8faa1524253f6bc6aa81868
---

# Tech Lead plan: CAP-132 FIFO-open cases fail by name within a spawn bound when O_NONBLOCK is dropped (G-1) (task ready-tl-triage)

Plan made at local main 13df09c3. Read only: the ticket, `test/cli/cap008-doctor-qe3.test.ts` (bounded `spawnSync` of the built CLI), `test/helpers/fake-names.mjs` (a `--import` preload that wraps `node:fs` and calls `syncBuiltinESMExports()` so the built `dist` code sees it), `vitest.config.ts` (globalSetup `test/helpers/build-dist.ts` builds `dist`). Nothing was run. Under owner delegation 4e367a7d and routing d6b5bc86.

## Open owner item R-132-3: does it decide scope?
**No.** The ticket puts `ledger.ts` and `input-file.ts` out of scope and says the ticket "does not grow for it"; a follow-up is the Orchestrator's and the owner's call. CAP-132 may start. Its E-lines need the owner's name **before merge**, not before start.

## Level
**senior**, adapter `grugops-software-engineer-senior`. Sum 8. Size S becomes **M** if criterion 1 finds a file beyond the two named (the ticket's own trigger).

## Scores
- **F1 = 2 (`UNKNOWN - verify`).** Known plan: 5 files (`test/cli/cap008-doctor-qe.test.ts`, `test/core/book/cap129-scan-swap.test.ts`, new `test/helpers/fifo-child.ts`, new `test/helpers/fifo-swap-preload.mjs`, new `test/helpers/fifo-scan-child.mjs`), which would be 1. The full case set is only known after criterion 1's sweep, so it is scored 2 per the rubric.
- **F2 = 1.** The child's swap hook is chosen (below) on a repo precedent but not verified on these cases (R-132-4).
- **F3 = 2.** Test integrity: restructures merged tests that pin a security control (ADR-0004 gf-arch24 no-hang), with E-lines.
- **F4 = 1.** New mix: `fake-names.mjs` preload + `cap008-doctor-qe3.test.ts` bounded spawn.
- **F5 = 2.** Cross-layer (a CLI file and a core file), child processes, new helpers.
- **F6 = 0.** Test files only.
- Rule fired: 6 (sum 8-12: senior), 7.

## CAP-060 trigger check
No match.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-132` from local main; Node 26.13.0 or later. All mutations in a throwaway worktree (never `git stash`, never committed).

**T1 Criterion 1 sweep (holds the suite lock for the whole sweep).** K4 mutation: drop `O_NONBLOCK` from `openRegular`'s flags in `src/core/book/read.ts:209`; `npm ci` and `npm run build` in the worktree, so spawned `dist` code has the mutation too. (a) Each light file from `grep -rl mkfifo test --include=*.test.ts` alone under `taskset -c 0 timeout -s KILL <K>`, K = max(300 s, 2 x its base time alone). (b) Every other light file in one run, `--maxWorkers=1`, `taskset -c 0`, 5400 s kill bound. List every case that does not finish (file and line) and every file that does. If the list holds a file beyond the two named, stop and report: the Tech Lead re-sizes to M before T2.

**T2 The child runner.**
- `test/helpers/fifo-swap-preload.mjs`, modelled on `fake-names.mjs`: active only when `CAPDESK_TEST_FIFO_SWAP` is set (JSON: the path and the call to arm, matching what the file's `vi.mock("node:fs")` hook arms today, `swapAtOpen` or `swapAt`); at that call on that path it replaces the file with a FIFO (`mkfifo`) and then makes the real call; `syncBuiltinESMExports()` carries it to `dist`'s named imports. It also records what the in-worker hook records today and the assertions read (`rec.swapAtOpen` consumed, `rec.opened`, `rec.bytesByPath`, as in `cap129-scan-swap.test.ts:176-190`), and writes that record as JSON to a file the parent names, so the 0-bytes-read and never-opened checks keep their values.
- `test/helpers/fifo-child.ts`: `runFifoCase(args, env, boundMs)` = `spawnSync(process.execPath, ["--import", <preload URL>, ...args], { timeout: boundMs, killSignal: "SIGKILL" })`; on `ETIMEDOUT`/`SIGKILL` it throws an error naming the case; returns stdout parsed as JSON. After each case, no opener is left (the child is killed; any FIFO the parent made is unblocked as `cap008-doctor-qe3.test.ts` does).
- `test/helpers/fifo-scan-child.mjs`: for the `cap129-scan-swap` rows, imports the built scan entry from `dist/core/book/` and prints its result as JSON.

**T3 Move the cases in place (E-lines).** Each moved case keeps its title and its assertions (same codes, messages, `file`, hints, order, 0-bytes-read, book-unchanged), now on the child's JSON. In-place edits keep the file and test counts equal to the base (criterion 3).
- G/W/T (criterion 2): Given the candidate with K4 in a scratch worktree, when the files run under `taskset -c 0`, then every listed case fails within its bound B + 10 s (B at most 30 s), vitest names each, vitest exits non-zero before a 300 s kill, and `pgrep` shows no child or opener left.
- G/W/T (criterion 3): Given the candidate without the mutation, every listed case passes with the same expected values.
- G/W/T (criterion 4): QE's K2 (`O_NOFOLLOW` dropped) and K3 (the `fstat` `isFile` check disabled), and the matching CAP-008 kills, each fail the same moved cases as at the base.
- G/W/T (criterion 5): each moved case runs 3 times single-file under `taskset -c 0`; B = 4 x the largest child time, rounded up to the next 5000, at least 10000 and at most 30000; the parent timeout is at least B + 5000 and at most 60000; the note shows the three times and the sum. A case whose B would exceed 30000 is not moved and goes to the Tech Lead.

## E-lines (owner signs each by name before merge; ADR-0001 gf-arch72)
Known now (the sweep may add more):
- **E-1** `test/cli/cap008-doctor-qe.test.ts:197` (ledgered file swapped for a FIFO): body runs through `runFifoCase`; declared timeout per criterion 5.
- **E-2** `test/cli/cap008-doctor-qe.test.ts:244` (ledger swapped for a FIFO): same.
- **E-3** `test/cli/cap008-doctor-qe.test.ts:255` (config swapped for a FIFO): same.
- **E-4** `test/core/book/cap129-scan-swap.test.ts:178`: the `"fifo"` row leaves the `it.each` table and becomes one `it` with the same title text through the child; the other rows and their `10_000` stay.
- **E-5** `test/core/book/cap129-scan-swap.test.ts:193`: same as E-4.
No new-file route avoids them: a hang in the old in-worker case still blocks the run, so the old cases must change. Each goes in the engineer note with file, line, old text and new text.

## Local runs (case A)
- **Suite-lock runs: 3** (criterion 1(b) batch run on the mutated worktree; the candidate gate form; `npm test -- --maxWorkers=1`), about 2 h 15 min, plus the criterion 1(a) sweep inside the first hold (each hanging file costs up to K, at least 300 s). Plan about 2.5 to 3 h of lock in two holds. At most one more gate pair after a red run.
- 0 at the base (batch 46 counts, note de47744d; Orchestrator confirms).
- T3's criterion 2, 4 and 5 runs are single-file light runs under `taskset -c 0`, no lock.

## Overlap with in-flight branches
None. CAP-086 edits `test/fixtures/cap129/scan-parity.golden.json`, not `cap129-scan-swap.test.ts`; no in-flight branch edits `cap008-doctor-qe.test.ts`.

## Dropped
- Any `src` change, including the open flags.
- The other two `O_NONBLOCK` sites (R-132-3).
- A nested vitest in the child (slower than a preload).
- Changing the global `testTimeout`, `hookTimeout` or the gate kill bound.

## Floor
- Every moved case keeps every assertion value.
- Each moved case still catches K2, K3 and K4.
- No child or FIFO opener is left after a run.
- Every E-line is listed for the owner's signature.
