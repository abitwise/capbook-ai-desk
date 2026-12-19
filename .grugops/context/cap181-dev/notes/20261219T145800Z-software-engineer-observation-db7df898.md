---
id: 20261219T145800Z-software-engineer-observation-db7df898
kind: observation
by: software-engineer
at: 2026-12-19T14:58:00.435Z
verified_by: 
confidence: high
refs:
  - CAP-181
  - 2eeec1f7
  - fba38bc9
  - NFR-10
  - CAP-128
  - CAP-129
supersedes: 
seal: sha256:5dde49791832d73c74227c74fcef38301c2c150a5b83933e935cecfdbb00c97b
---

CAP-181 built and committed, but **criterion 1 is missed by `cap129-command-listings` (54.2% of base, limit 50%)**. Per the routing note I changed neither the criterion nor any check. The ticket goes back to the Tech Lead. The other two files meet criterion 1.

**Commit:** `7ce0483f73daa20e562b43d028c10252ff20b71f` on `grugops/ticket-to-pr-CAP-181`, worktree /tmp/capdesk-cap181, parent `main` b818acef. Not pushed, not merged, no board move. 3 files, +110 -13, all under `test/cli/`. Node v26.15.1, npm 12.2.3.

## Criteria

| # | Result | Evidence |
|---|---|---|
| 1 Speed | **cap129 MISSED**; qe and repeated-id met | Times below. cap129 median 5.89 s against 10.87 s is 54.2%; the limit is 50%, i.e. 5.43 s. |
| 2 Same tests | Met | JSON reports, base and candidate: 80 of 80 pass, 0 failed, 0 skipped, 0 todo; per file 4, 50 and 26; the sorted full names are equal. |
| 3 Own book, shared book checked, shuffle | Met | Every run uses a copy (`counted` already copied; the two CAP-128 `bookWith`/`freshBook` now `cpSync` the shared book). `afterAll` compares `fullSnapshot` of each shared book with the one taken at build time. Shuffle `--sequence.shuffle.tests --sequence.seed=1,2,3`: all pass, 80 of 80 each; I confirmed that seed 1 does reorder the cap129 tests. A throwaway test that deletes a file in a shared book makes the file exit 1 on an `AssertionError` from `afterAll`, in all three files (cap129 `prices/`; qe and repeated-id `instruments.yaml`). The throwaway lines are removed. |
| 4 No assertion lost | Met | `git diff -U0` has no removed `expect` line and no changed pinned number or test timeout. The only added `expect` lines are the 3 `afterAll` checks. Added: one `120_000` hook limit per file, on `beforeAll`. |
| 5 Faults caught | Same on both sides (QE still picks its own) | Mutant A, `if (ids.has(entry.id))` made `if (false && ...)` in `src/core/instruments/master.ts`: base and candidate both fail 41 tests in qe and 17 in repeated-id, same names (58 of 58). Mutant B, one extra `readdirSync` of `prices/` in `walkBook` (`src/core/book/read.ts`): base and candidate both fail the 4 of 4 cap129 tests, same names. `src/` restored by `git checkout src`. |
| 6 Gate | Partly | `npm run lint` 0, `npm run typecheck` 0, `npm run build` 0, prettier clean on the 3 files. The full gate and coverage were **not run** (the suite lock is not mine). Only the 3 files differ from `main`. |

## Times (criterion 1)
Taken after the batch 57 gate ended (lock gone, `GATE batch57 PASS` at about 14:34Z). `taskset -c 3`, `vitest run --project light --maxWorkers=1 <file>`, no coverage, process wall in seconds, 3 alternating pairs per file. Another light run of CAP-173 was on core 1; load average 2.6 to 3.7. Script and logs: scratchpad `cap181-dev/time.sh`, `times.txt`, `t-*.log`.

| File | Base walls | Candidate walls | Medians | Ratio |
|---|---|---|---|---|
| `cap129-command-listings` | 10.68, 10.87, 10.96 | 5.95, 5.89, 5.70 | 10.87 / 5.89 | **54.2%** |
| `cap128-qe` | 12.77, 12.79, 12.96 | 4.06, 4.02, 4.01 | 12.79 / 4.02 | 31.4% |
| `cap128-repeated-id` | 7.80, 7.86, 7.88 | 3.53, 3.51, 3.50 | 7.86 / 3.51 | 44.7% |

The pairs are tight (spread under 0.3 s), so the result is not noise. The machine now runs faster than at the plan's probe (base cap129 about 11 s, not 19 to 28 s), so the fixed part is a larger share. Breakdown of cap129, from `--reporter=verbose`: base tests 1.70 to 1.91 s each (7.2 s of 9.5 s Duration); candidate tests 0.25 to 0.38 s each (1.2 s of 5.0 s Duration). So for the candidate: about 2.3 s vitest start-up, about 1.5 s for the one `beforeAll` build of both books, about 1.2 s for the four tests, plus about 0.4 s of process start and `tsc` build. It needs about 0.4 s less to reach 50%. I found no further saving inside the ticket's scope (the books must still be built once, and each command still runs on a copy). Ideas for the Tech Lead, none tried: have `beforeAll` not copy a second time (about 0.1 s, too small), or build the 1-file book by a cheaper route (changes the ledger, so not safe), or restate criterion 1 for that file (an owner decision, per AGENTS.md).

## E-lines (3, for QE/E2E; set-up only)
Exact text, as committed. Each file also gains imports (`mkdtempSync`, `realpathSync`, `cpSync` where missing, `tmpdir`, `beforeAll`, `afterAll`, `fullSnapshot` in the CAP-128 files) and `afterAll`.

**E-181-1, `cap129-command-listings.test.ts`**
- Before: `const one = counted(bookWith(1), argv, read);` and `const many = counted(bookWith(64), argv, read);`
- After: `const one = counted(shared(1), argv, read);` and `const many = counted(shared(64), argv, read);`
- New: `beforeAll(() => { dir = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-cap129-"))); for (const n of SIZES) { cpSync(bookWith(n), shared(n), { recursive: true }); built.set(n, fullSnapshot(shared(n))); } }, 120_000);` and `afterAll` that compares `fullSnapshot(path.join(dir, \`book-${n}\`))` with `before` for each size, then `rmSync(dir, ...)` in `finally`, with the guard `if (dir === "") return;`.
- Comment before: `// Timeout below: two books and two child runs; a bound, never an assertion.` After: `// Timeout below: two copies and two child runs; a bound, never an assertion.`

**E-181-2, `cap128-qe.test.ts`**
- Before: `function bookWith(text: string): string { const root = computeBook({...}); writeFileSync(path.join(root, "instruments.yaml"), text); return root; }` with the doc comment `/** The ledgered book, then instruments.yaml hand-edited to \`text\`. */`
- After: the `computeBook({...})` call (same arguments) moves into `beforeAll(() => { dir = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-cap128-"))); const root = computeBook({...}); cpSync(root, shared(), { recursive: true }); built = fullSnapshot(shared()); }, 120_000);`. `bookWith(text)` is now `const root = path.join(tempDir(), "book"); cpSync(shared(), root, { recursive: true }); writeFileSync(path.join(root, "instruments.yaml"), text); return root;`, doc comment `/** A copy of the ledgered book, instruments.yaml hand-edited to \`text\`. */`. `afterAll`: `if (built !== undefined) expect(fullSnapshot(shared())).toEqual(built);` then `rmSync(dir, ...)` in `finally`, with the guard `if (dir === "") return;`.

**E-181-3, `cap128-repeated-id.test.ts`**: the same as E-181-2, in `freshBook(m: Master)`. Doc comment before `/** The ledgered book, then instruments.yaml hand-edited to \`m\`. */`, after `/** A copy of the ledgered book, instruments.yaml hand-edited to \`m\`. */`.

The new limit, `120_000` ms on `beforeAll` in each file (a hook defaults to 10 s; the precedent `cap129-scan-parity` uses the same), is new; no existing limit changes. QE should name it in its approval.

## Deviations from the plan and the draft patch
None in the code: the draft patch applied cleanly and I kept it as it was, after checking each hunk against the plan and the ticket. Where I went beyond the plan: I ran mutant B and the throwaway write in `cap128-qe` (the plan had not tried it there), and I measured with `taskset -c 3` and three pairs.

## Not run
The full gate and coverage (criterion 6); macOS (the hosted times are for after the push); the 80 line coverage threshold; `test/build/package-files.test.ts` (fails under npm 12, CAP-175, not mine); a second round of pairs. The worktree has no `dist/` left in git (ignored). Scratchpad `cap181-dev/` still holds the logs and copies of base and candidate files; nothing else was written outside the worktree.
