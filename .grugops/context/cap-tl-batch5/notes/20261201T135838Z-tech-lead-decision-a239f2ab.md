---
id: 20261201T135838Z-tech-lead-decision-a239f2ab
kind: decision
by: tech-lead
at: 2026-12-01T13:58:38.394Z
verified_by: 
confidence: high
refs:
  - CAP-119
supersedes: 
seal: sha256:117ca9b9be6fa59af3df4f5bb12e440e14727b1f3c1068d95734e57d8d894151
---

Tech Lead plan, CAP-119, subtask cap-tl-batch5, 2026-12-01. Planned against local main 2f28161 (unpushed; origin/main d643b50) with `git show`/`git grep` only. Inputs: the ticket (gf-plan86), QE note a3b70da2 (ci-red-diag2) §3, §4 (e1) and Unknowns, BA/PM note 3681b979 (gf-plan86), ADR-0001 gf-arch72 and gf-arch78, ADR-0016 gf-arch78, vitest 5.1.2's `BaseSequencer` (node_modules/vitest/dist/chunks/index.6pLw0FLK.js:7894), `.github/workflows/ci.yml`.

No suite was run and no worktree was used. The models below are scratch scripts in `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/`, all read-only on QE's CI log `cidiag2-clean.log` (run 46641566081):
- `tlb5-sched.mjs`: BA/PM's `plan86-sched.mjs` with the real file sizes;
- `tlb5-grid.mjs`: the size positions;
- `tlb5-cuts.mjs`: every cut from 20 to 45, with the writer in file 1 or 2;
- `tlb5-robust.mjs`: adds policy-heap, sizes ±300 bytes, and a local model from the per-test durations in the int33 gate JSON.

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 7 (F1 1, F2 1, F3 2, F4 1, F5 1, F6 1). Rules fired: 5 (sum 4-7) and 7 (F3 = 2). Not XL; one PR, 3 files. Not `In Design`: the approach (a 2-file split under the unchanged heavy project) needs no design. **Dispatchable: after one BA/PM text pass.** The ticket's own rule applies: "The Tech Lead may propose another cut from a measurement. In that case BA/PM rewrites O-2's line ranges before the owner signs." This plan proposes another cut and layout (below). BA/PM rewrites O-2, then the Orchestrator takes O-1 and O-2 to the owner and dispatches. Merge waits for the owner's sign-off on O-1 and O-2 (one set).

## The default layout fails the ticket's own criterion 8 by the ticket's own model
Facts:
- **vitest 5.1.2's `BaseSequencer.sort`**: with no cached result for a file, it sorts by file size, larger first ("run larger files first"). With cached results it sorts by duration, longer first.
- **CI has no cache.** `.github/workflows/ci.yml:44` runs `npm ci --ignore-scripts` on a fresh runner, with no cache step. So CI orders the heavy files by size: the model QE and BA/PM used.
- **Locally there is a cache**: `node_modules/.vite/vitest/<hash>/results.json` exists in the main checkout. So local runs order by duration, and the two calibration files both start first. **A local run is optimistic.**

Sizes at 2f28161 (bytes): p4b-qe 15158, p4b-children 12863, parse-work-write 11291, positions-diff-heap 10532, cap074-qe 9932, parse-work-read 9499, write-cap 9136, policy-heap 7065, write-p4b 5694, diff-qe 5608, calibration 4559, calibration-p4b 17385.

**The default O-2** (shapes 1-32 stay; shapes 33-61 and the writer move): the files are about 9469 and 14071 bytes, against BA/PM's assumed 11000 and 12000. So the first file sorts 7th and starts late.

The ratio is the heavy phase over the heavy sum; the ticket's pass line is 0.58. Policy-heap is included at its local share (20 s of 752 s locally), scaled to each leg.

| layout | local | ubuntu 24.x | ubuntu 26.x | ubuntu 24.11.0 | macOS 26.x | macOS 24.x | worst at ±300 bytes |
|---|---|---|---|---|---|---|---|
| default: cut after 32, writer moves | 0.559 | 0.587 | 0.586 | 0.585 | 0.599 | 0.609 | 0.609 |
| **proposed: cut after 28, writer stays** | 0.510 | 0.511 | 0.508 | 0.510 | 0.512 | 0.517 | **0.517** |

- **The default:**
  - fails 0.58 on all 5 CI legs;
  - saves only about 100 s on ubuntu 24.x, and nothing on macOS 24.x (about 1555 s against 1536 s now);
  - passes locally (0.559), so criterion 5 would pass and criterion 8 would then fail after the push.
- **The proposed layout:**
  - saves about 306 s on ubuntu 24.x (to about 1378 s), 250 s on 26.x, 239 s on 24.11.0, 137 s on macOS 26.x and 216 s on macOS 24.x (to about 1320 s);
  - puts the macOS 24.x job at about 2154 s, leaving about 546 s of the 2700 s limit;
  - splits the calibration time 849 / 835 s on ubuntu 24.x and 821 / 714 s on macOS 24.x, 47-53 % each, inside criterion 5's 40-60 % band;
  - is the best robust row of the sweep. Cuts after 37 or 38 also model at 0.52 or less, but split about 63 / 37 % and fail the band.
- In the unperturbed sweep (`tlb5-cuts.mjs`, without policy-heap), the worst leg of every writer-stays cut from 20 to 45 is between 0.509 and 0.573. For every writer-moves cut from 24 to 45 it is between 0.601 and 0.653. The writer's placement decides the result, more than the cut.

These are models, not runs (QE Unknowns). Criteria 5 and 8 measure them.

## Owner items, re-read at 2f28161
**O-1 (unchanged by this plan).** `vitest.config.ts`:
- line 11 `  "test/cli/positions-diff-heap.test.ts",` and line 12 `  "test/core/model/parse-work-calibration-p4b.test.ts",` match;
- the list (lines 8-21) has 12 entries, with `test/cli/policy-heap.test.ts` at line 10 (CAP-010). d643b50 had 11;
- light `exclude: [...HEAVY_TEST_FILES]` is at line 80, heavy `include` at line 88, `maxWorkers: 2` at line 91;
- the new line `  "test/core/model/parse-work-calibration-p4b-2.test.ts",` goes between 11 and 12 (`-` sorts before `.`).

**O-2, the default, as written.** In `test/core/model/parse-work-calibration-p4b.test.ts` (441 lines, 17385 bytes, 61 shapes and the writer, 62 tests), every range matches its text:
- shape 32 `"blank-block-and-flows"` at 139-142; shapes 33-61 at 143-256, with section comments at 149-151, 158, 182 and 189-194; `};` at 257;
- helpers 258-336 (`--max-old-space-size=1536` at 306); `WRITER` 338-375; the describe and loop 377-396 (`180_000` at 395); the writer test 398-440 (`420_000` at 440); `});` at 441;
- the imports at 21-23. `execFileSync`, `mkdtempSync`, `rmSync` and `tmpdir` are used only by the writer;
- the constants at 34-39. `COLLECTION_KEY` (39) is used only by shapes 47-61 (6 uses). `DUPLICATE` (38) is used in both halves. `INVALID`, `TAGS` and `MULTIPLE` are used only by shapes 1-28, and `ALIASES` by shapes 1-28 and shape 31 (`dq-and-aliases`).

**O-2, proposed (for BA/PM to write into the ticket).** The cut is after shape 28, `"doc-starts"` (lines 129-132). The writer's cash builder stays in the merged file.
- **Merged file, lines removed:**
  - line 39 `const COLLECTION_KEY = "a map key is a list or map";`, unused once shapes 47-61 leave;
  - lines 133-256: shapes 29-61, from `"dq-long"` to the end of `"key-staircase-8"`, with their section comments.
- **Merged file, changed:** header lines 3-6. They name CAP-094 QE's 9, the first 19 of gf-arch65's 26 (with `">"` as its own shape, up to `"doc-starts"`), and the writer's cash builder, and they name the second file for the rest.
- **Merged file, unchanged:** the imports (lines 21-23), `WRITER` and the writer test.
- **The merged file then holds 29 tests:** 28 shapes and the writer.
- **New file `test/core/model/parse-work-calibration-p4b-2.test.ts`**, in this order:
  - the header: a copy of 1-20, with 3-6 reworded to name gf-arch65's last 7 (from `"dq-long"`), gf-arch73's collections nested in flow collections, the cash-like rows and gf-arch75's block collections, and the first file for the rest;
  - line 21 as `import { spawnSync } from "node:child_process";` (22 and 23 left out);
  - lines 24-33;
  - lines 35 (`ALIASES`), 38 (`DUPLICATE`) and 39 (`COLLECTION_KEY`); 34, 36 and 37 left out, because no moved shape uses them;
  - lines 40-45;
  - lines 133-256, then line 257 `};`;
  - lines 258-336 (`BUILD`, `CHILD`, `solve`, `runChild`);
  - lines 377-396 (the same `describe` title and the per-shape loop with `180_000`);
  - line 441 `});`.
  - Left out: `WRITER` (338-375) and the writer test (397-440).
  - **33 tests.**
- **Totals:** 62 tests, the same titles, and the test-file count up by 1.
- **Predicted sizes:** about 12730 and 10866 bytes (±300 for the header rewording and Prettier). The heavy order is then p4b-qe, p4b-children, calibration-p4b, parse-work-write, calibration-p4b-2, and so on.
- **Ticket lines BA/PM updates with O-2:**
  - Scope "Where to cut" and its table text;
  - "After the move": 29 and 33, not 32 and 30;
  - criterion 1's "the 61 `SHAPES` entries ... equal base lines 46 to 256" stays true as written.

## The guards, unedited
**`test/build/heavy-files.test.ts`** (`git diff <base> -- test/build` empty):
- **line 49:** both calibration files carry `"--max-old-space-size=1536"` in their own `runChild`, and both are listed;
- **line 54:** both listed files exist;
- **line 69:** 2 projects;
- **lines 75 and 79:** exclude and include equal the list;
- **line 82:** `maxWorkers` 2.

**A second guard the ticket does not name: `test/build/heavy-files-qe.test.ts`.** It also passes unedited:
- **line 92:** the list equals the heavy files in every flag spelling;
- **lines 98-105:** no file under `test/` other than a `*.test.ts` carries a heap cap.

So `solve`, `runChild`, `CHILD` and `BUILD` are copied into the new file, never moved into a shared helper module. A helper with the 1536 flag fails line 105 (gf-arch73 rule 7). BA/PM adds this guard to criterion 4.

## Reach
- Files:
  - `vitest.config.ts` (O-1, one line);
  - `test/core/model/parse-work-calibration-p4b.test.ts` (O-2, the removals and the header);
  - the new `test/core/model/parse-work-calibration-p4b-2.test.ts`.
- `HEAVY_TEST_FILES` readers: `vitest.config.ts:80` and `:88`, `test/build/heavy-files.test.ts:49,53,75,79`, and `test/build/heavy-files-qe.test.ts:92`. None is edited.
- No other file names the calibration file (`git grep` at main: only `vitest.config.ts:12`).
- **Dropped:** QE (e2) 3 workers, (e3) a separate heavy job, (e4) a larger limit, a 3-way split, a custom `sequence.sequencer` or a duration cache in CI, padding files to steer the size order, a shared helper module, renaming the merged file, and any change to a shape, pinned result, `KILL_MS`, timeout, heap flag, `maxWorkers`, `groupOrder`, `ci.yml`, `src/`, an NFR or an ADR.
- **Floor:**
  - every test, assertion, pinned result, kill timer, declared timeout and heap flag moves byte for byte;
  - the 62 titles are kept, and the skip count is 0;
  - both guards are unedited and green;
  - nothing is merged before the owner signs O-1 and O-2.

## Dev tasks
**T1. O-1.** `vitest.config.ts`: insert the one line between 11 and 12.
- Given the head, when `test/build/heavy-files.test.ts` and `test/build/heavy-files-qe.test.ts` run, then all 4 and all 3 of their tests pass. `git diff <base> -- test/build` is empty (criterion 4).

**T2. O-2, as rewritten by BA/PM** (the proposed layout above).
- Build the new file from base ranges by script, not by hand: a scratch script that cuts the named line ranges from `git show <base>:test/core/model/parse-work-calibration-p4b.test.ts` and writes both files. Then hand-edit only the header lines 3-6 and line 21 of the new file. Run `npx prettier --write` and `npx eslint --fix` on both files and declare any reflow.
- Given base and head, when the comparison script runs, then:
  - every base range O-2 names appears byte for byte in the file O-2 names, in order;
  - the SHAPES entries of the first file then the new file equal base lines 46-256;
  - the only other changed lines are the headers, line 21 of the new file, and the removed line 39 (criterion 1).
- Record the script's output and both files' byte sizes, and compare them with 12730 and 10866. If a size is more than 300 bytes off, re-run `tlb5-robust.mjs` with the cut as its 4th argument `'[[28,1]]'`, with the real sizes edited in, and record the result.

**T3. Same tests and every shape passes** (criteria 2 and 3). Given the gate JSON at base and head:
- the suite's test count is equal;
- each of the 62 titles in the two files matches one at base;
- N = 0, and the test-file count is the base's plus 1;
- each parse child exits normally with its pinned result, and the writer builds 258835 rows.

Record each child's maxRSS and wall from the `CAP-103 calibration` lines.

**T4. Heavy phase on Linux, before and after** (criterion 5).
- **Base worktree:** `git worktree add --detach <path> <base>`, then `npm ci`.
- **Before every timed run, in that worktree, remove the vitest results cache:** `rm -rf node_modules/.vite/vitest` (a regenerated cache, not a tracked file). CI has none, so this gives CI's size order. Without it, a local run orders by cached duration and passes layouts that fail on CI (the table above).
- Each run is the gate form with `timeout -s KILL 1200`, holding the shared suite lock. Run base, head, base, head.
- **From the JSON (`testResults[].startTime` and `endTime`, present in vitest 5.1.2's JSON report; the TL read them in int33-vitest.json), record:**
  - the heavy phase (latest end minus earliest start over the listed files);
  - the heavy sum;
  - each calibration file's duration and share;
  - each file's start and end, as the two worker lanes;
  - the order the files started in;
  - the load at the start and end.
- **Local base:** int33 and qe010r4 gave a heavy phase of 742-752 s, a sum of 1198-1216 s and a ratio of 0.619, and the calibration file took 742-752 s. Those runs had the cache.
- **Pass:**
  - the head median is below the base median;
  - each head run is at most 0.58;
  - each calibration file takes 40-60 % of the two files' summed time.

The local model for the proposed layout gives 0.510.

**T5. Scope** (criterion 6):
- `git diff <base> -- vitest.config.ts` adds O-1's line only;
- `git diff <base> -- test` touches only the two calibration files;
- `git diff <base> -- src .github package.json package-lock.json eslint.config.js test/build` is empty.

**T6. Gates** (criterion 7), as a non-root user, in the worktree:
- the gate form with `timeout -s KILL 1200`. The AGENTS.md form's 600 is stale since CAP-103: local walls were 775-821 s, and QE, CAP-113 and CAP-115/116 runs used 900. Record the bound used;
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"`;
- `npm run lint` (with `--ignore-pattern '.claude/'` where worktrees exist), `npm run typecheck`, `npm run build` and `npm test`. Each exits 0.
- No skip, todo, only, runIf, skipIf or retry. The PR names the owner note for O-1 and O-2.

**T7. Engineer note:** T1-T6 with the loads. Criterion 8 (the CI run after the owner's push) is the Orchestrator's Board note, read with `cidiag2-files.mjs <log>`. It records each leg's heavy phase, heavy sum, both calibration files' times and their start order.

**Machine time:** about 4 timed gate runs of 800 s or less, plus the gate and `npm test`. That is about 1.5 h holding the suite lock.

## Scores
- F1 = 1. 3 files: `vitest.config.ts`, `test/core/model/parse-work-calibration-p4b.test.ts`, and the new `test/core/model/parse-work-calibration-p4b-2.test.ts`.
- F2 = 1. The files, exact ranges and Given/When/Then are named here. But the ticket's O-2 still carries the default layout until BA/PM rewrites it. The layout rests on a model whose CI order is `UNKNOWN - verify` until criterion 8.
- F3 = 2. Tags: test integrity (merged tests move, the test-file count and the heavy list change: gf-arch72) and config (`include` and `exclude`: gf-arch78).
- F4 = 1. A new mix of known patterns. Heavy-list entries have precedent (CAP-103's p4b-children and p4b-qe, CAP-010's policy-heap). A merged heavy file split by line ranges and placed by the sequencer's size order has none.
- F5 = 1. No new test case, but one new test file in one layer (heavy), and before-and-after measured runs.
- F6 = 1. One entry added to an exported list with 7 reads in 3 modules. The contract (the guard assertions, the project shape) is unchanged. Read as "shared contract across modules", F6 would be 2 and the sum 8 (senior). TL judgment: 1, because no reader's code or expectation changes.

## Risks
- **R-119-1** (the order): confirmed as the main risk and now quantified. The proposed layout holds at 0.517 or less under ±300 bytes, but a later edit to any heavy file can reorder the list. The guard is the mitigation: T4 and criterion 8 record the start order, and a ratio above 0.58 returns the ticket to QE.
- **R-119-2** (policy-heap): modelled at its local share. It is small (20 s locally) and does not change the result.
- **R-119-3** (one-sided growth): CAP-117 part i adds shapes. Adding them to the second file grows it toward the first file's size; the ticket that adds them records both sizes and the order.
- **R-TL-119-1:** the local cache hides the CI order (T4). That is why T4 removes the cache before each run.
- **R-TL-119-2:** the gate's 600 s kill bound is stale (T6). The Orchestrator confirms the bound (R-1 is owner-approved) and routes AGENTS.md to the scribe.

## Parallel build and merge order (with CAP-118)
- **Parallel: yes.** The file lists are disjoint (CAP-118: `test/core/model/parse-work-p4b.test.ts` only, a light file with no heap cap). The timed runs share the machine and the suite lock: CAP-118's short runs go first.
- **Merge order: CAP-118 first** (P0), then CAP-119 rebased on it. No conflict is possible. CAP-118 shortens the light phase only, so CAP-119's heavy-phase figures are unaffected.
