---
id: 20261219T003600Z-tech-lead-decision-ad053cdd
kind: decision
by: tech-lead
at: 2026-12-19T00:36:00.541Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - FEAT-001
  - CAP-041
  - CAP-050
  - CAP-051
  - CAP-174
  - ADR-0004
  - ADR-0011
  - NFR-03
  - NFR-10
  - 0a7153fa
  - 650d0a12
  - ad3a459f
  - 5c903094
  - 3f34ebd0
  - 13ebc0e3
  - 47bef408
supersedes: 
seal: sha256:02ce6a91544809934b693b28c7dddcdb24cbd9a935ac085a5d6952cb9f6bbbc5
---

CAP-168 Tech Lead plan (task cap168-tl, 2026-12-19). Read at the batch head a68f202e. Inputs: the ticket, notes 650d0a12, ad3a459f, 5c903094, 3f34ebd0, 13ebc0e3 and 47bef408, and the ADR-0004 pointer, which is already on `main`. No test was run. I replayed the T1 selector on the planned file list.

## Go

**Mid, sum 7. Size S confirmed. One PR, no split.** It can start when CAP-041 is on `main`. No Architect question, and no criterion or ADR change. One owner point: the wording of criterion 8 (below). It does not hold up the build.

Adapter: `grugops-software-engineer-mid`.

| Factor | Score | Fact |
|---|---|---|
| F1 files | 2 | 6: 4 in `src/` (1 new) and 2 new test files. `docs/commands.md` makes 7 if criterion 8 is approved |
| F2 spec | 0 | Files, changes and cases are named below |
| F3 risk | 2 | Concurrency (the book lock) and data writes (the ledger) |
| F4 novelty | 1 | `writeAll` in `writer.ts` is the precedent; cutting a file back is new here |
| F5 tests | 2 | Core, CLI and one child process |
| F6 blast | 0 | No exported signature changes. In `src/`, `appendEntry` has 1 caller and `takeLock` has 2 |

One more point would give senior. If the engineer has to change a signature or a lock rule, stop and ask for a new score.

**Criterion 1: the first option.** A short write is finished and the command exits 0. Criterion 2 covers a write that cannot be finished.

## Dev tasks

**T1 `src/core/book/write-all.ts` (new).** Move `writeAll` there from `writer.ts`, because `writer.ts` imports both other files. It also reports how far it got:

```ts
/** Writes every byte, or throws; `done.written` counts the bytes that went out. */
export function writeAll(fd: number, bytes: Uint8Array, done = { written: 0 }): void
```

`writer.ts` only swaps the function for an import. Afterwards this file holds the only `writeSync` under `src/` (criterion 5).

**T2 `src/core/book/ledger.ts`, `appendEntry`.**
1. After `mustBeRegular`, take the size from `fstatSync(fd)`.
2. `writeAll` the line as UTF-8 bytes.
3. If `writeAll` throws and `written > 0`, take the size again. Only if it equals the old size plus `written`, call `ftruncateSync(fd, oldSize)` and `fsyncSync(fd)`. A fault in this step is swallowed. Then rethrow the first error.
4. The normal `fsyncSync` stays **outside** that catch. If only the fsync fails, the line is whole and must stay.

**T3 `src/core/book/lock.ts`, `create`.** Use `writeAll`. If the write or the close throws, close the file, unlink it, and rethrow the first error, also when the unlink fails. Never unlink after `EEXIST`: that file is someone else's. `takeLock` does not change; its `finally` already removes the guard.

**T4 `docs/commands.md`, only after the owner's yes to criterion 8.** Two sentences in `adapter generate`, after "follow its hint first".

**T5 checks.** Lint, typecheck, build, then the T1 gate with the exclude list its selector prints, and the CI-mode check.

## Tests (Given/When/Then)

Both files are light. No edit to `vitest.config.ts`.

**`test/cli/short-write.test.ts`**, `prices set` through `run()` with `node:fs` wrapped:
- **Criterion 1.** The append's first write takes half the line: exit 0, 1 new whole line, `HEAD` equals the disk, `doctor` clean.
- **Criterion 2.** Half the line, then `ENOSPC`: as written. Run it for a new prices file and for a changed one, because `doctor` gives them different hints. Repeat with a write that takes 0 bytes instead of throwing.
- **`autocommit: false`.** The same fault: exit 1 and the ledger byte-identical. Do not assert the third bullet of criterion 2 (known limit).
- **Criterion 3,** with half a write then `ENOSPC`, and with `ENOSPC` at once, at three places:
  - `.capdesk/lock`;
  - `.capdesk/lock.break` while a stale lock is broken: the stale lock stays, and the next write gives `LOCK_BROKEN`;
  - `.capdesk/lock` again after the stale one was removed (not in the ticket): no lock and no guard left, and the next write exits 0 with no warning.
- **Criterion 4.** The built CLI in a child, under `bash -c 'ulimit -f <n>; exec ...'`. Grow the ledger until the next line crosses the limit, and keep every other file well under it. Assert a non-zero exit, the ledger and `HEAD` unchanged, and the new prices file on disk. That last one shows that the ledger write was the one that failed.

**`test/core/book/append-cut.test.ts`**, `appendEntry` directly:
- Given other bytes were added to the ledger during the failed append, then nothing is cut and the first error is thrown.
- Given `ftruncateSync` throws, then the first error is thrown, not the second, and `doctor` gives `CHAIN_BROKEN`.
- Given only `fsyncSync` throws, then the whole line stays.

**Two traps in the wrapper**
- Accept a string and bytes, or the cases cannot be shown red at the base.
- For the lock, match any `wx` open of a name that starts with `lock`, with `lock.break` as its own case. CAP-174 writes the lock's text to `scratch/lock.<pid>...` first, so these cases should then pass there unedited.

**Show once:** criteria 1, 3 and 4 red at the base; criterion 2 red without the cut; the "other bytes" case red without the size check.

## For QE/E2E

- **E-168-1: no existing test should need an edit** (criterion 6). I read the three test files that wrap or call `writeSync`: `writer-short-write.test.ts` passes ledger bytes through whole, `cap041-kill-qe.test.ts` takes strings and bytes, and `cap076-qe.test.ts` writes in its own child. This is from reading, not from a run. If one fails, stop and report it.
- **E-168-2: one comment goes out of date.** The header of `writer-short-write.test.ts` says lock and ledger lines are strings. Criterion 6 forbids the edit, so it stays.
- **E-168-3, look at:** `adapter generate` with the append failing, then a rerun. It should give the conflict on the install record, and finish after the git restore. Also a real SIGKILL during the append, which still gives `CHAIN_BROKEN`.
- **E-168-4, macOS:** criterion 4 runs on the hosted macOS leg for the first time after the landing. `UNKNOWN - verify`.
- **For the code review:** the cut is the first code that removes bytes from the ledger. Check that it runs only under the lock, only on this call's bytes, and never after a whole line.

## Criterion 8: proposed wording for the owner

Not applied. The draft says a run "stopped" during the ledger write gives `CHAIN_BROKEN` next. After this ticket that is true only when the process was **killed**. A run that failed, for example on a full disk, cuts its own line off, and the next run gives the conflict of step 4, which the docs already describe.

- **Criterion:** "**(Docs)** **Given** the `adapter generate` section of `docs/commands.md`, **then** it says that a run killed while the ledger entry was being written gives `CHAIN_BROKEN` next, and that a run killed just before the commit leaves `UNCOMMITTED` in `doctor` until the next write that commits."
- **Docs text:** "If it was killed while the ledger entry was being written, the next run gives `CHAIN_BROKEN`: see Recovery, then follow the hint of step 4. If it was killed just before the commit, the rerun writes nothing and `doctor` reports `UNCOMMITTED` until the next write that commits."

If no answer comes before the code review, land without T4. BA/PM then moves the two sentences to another ticket.

## Collisions and order

| Ticket | Shared files | Overlap |
|---|---|---|
| CAP-041 | `writer.ts` | Must be on `main` first: T1 moves its `writeAll` |
| CAP-050 (13ebc0e3) | none; `docs/commands.md` with T4 | Other sections. Any order |
| CAP-051 (47bef408) | `writer.ts`; `docs/commands.md` with T4 | Small. This ticket touches the imports and `writeAll`; CAP-051's core half touches `onLocked`, `writeBuilt` and types. Whoever merges second rebases |
| CAP-174 | `lock.ts`, `create` | Real. It comes after this ticket and uses T1 and T3 |
| CAP-171 | unknown | Not planned yet |
| CAP-046, 170, 172 | `docs/commands.md` with T4 | Their branches do not touch the four `src/` files |

**Best order: CAP-041, CAP-168, the core half of CAP-051, CAP-174.** CAP-168 goes before CAP-051 because it is small and on the M0 exit list. CAP-050 can run beside all of them.

## T1 estimate

**About 1850 to 2000 s on one core, `UNKNOWN - verify`, over the 1200 s target.** Four calibration files stay out; `parse-work-p4b-children.test.ts` runs, because it reaches all three changed files. The base is batch 53's T2 (2363 s) less those four (525 s), both from note 47bef408, plus my guess for the new tests. The first batch 54 T2 took 4081 s for vitest, and I do not know why. If that is the new normal, expect about 3400 s. Correct this with the recut's figure.

## Dropped

Repairing a torn line that a later command finds; a ledger written through a temp file; a new error code or hint; a retry after `ENOSPC`; a scan test that bans `writeSync` (criterion 5 is a reviewer's check); the kill case (CAP-174).

## Floor

Never cut a whole line or another writer's bytes; never remove a lock this call did not make; the first error is the one reported; no commit after a failed append; synthetic data only.

## Next

- **Orchestrator:** copy the level, the sum and this note's id into the ticket (I was told not to edit it). Put the criterion 8 wording to the owner, in place of the draft in ad3a459f. When CAP-041 is on `main` and a place is free, move the ticket to Ready for Dev and dispatch `grugops-software-engineer-mid`.
- **BA/PM:** the ticket is ready once CAP-041 has merged; criterion 8 is optional.
