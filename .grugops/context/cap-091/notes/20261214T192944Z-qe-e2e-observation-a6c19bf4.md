---
id: 20261214T192944Z-qe-e2e-observation-a6c19bf4
kind: observation
by: qe-e2e
at: 2026-12-14T19:29:44.756Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - cap091-qe
  - 99474599
  - 58d2da61
  - ADR-0026
  - NFR-10
  - NFR-14
  - test/cli/cap091-qe.test.ts
  - 51525715
  - af776832
supersedes: 
seal: sha256:f181f9a0e2010036726204047a6aea41d756f1c272dab079c1c2e721bc2a949b
---

# cap091-qe (qe-e2e): commands run and mutation results

Task cap091-qe, 2026-12-14. Worktree /tmp/capdesk-cap091-qe, branch grugops/qe-CAP-091 (cut from 99474599, head 58d2da61). node_modules symlinked to /tmp/capdesk-cap144/node_modules, as in the dev worktree. No suite lock taken, no heavy file, no full suite, no stash.

## Commands
- Each vitest run: `taskset -c 0 timeout -s KILL 300 npx vitest run <file> --maxWorkers=1 --coverage.enabled=false`.
- The base run: `git show f77493e4:src/core/book/init.ts > src/core/book/init.ts`, then run, then `git checkout HEAD -- src/core/book/init.ts`.
- Mutants: a scratch script edits init.ts, both cap091 files are run, then `git checkout HEAD -- src/core/book/init.ts` (tree clean after).
- Also run: `npx eslint`, `npx prettier --check` on the new file, `npm run typecheck`. All exit 0.

## Results
- At head: QE file 13/13 (x4 runs), dev file 10/10. Light regression: init.test 15, cap087-qe 24, cap087-book-check 12, init-escape 3, init-escape-qe5 3, src-layout 151, invisible-chars 8, privacy 5. No skips. /tmp capdesk-book-* count unchanged (42 before, 42 after).
- At base init.ts: QE file 10 failed, 3 passed. The 3 that pass pin kept behaviour and are each killed by a mutant below.

## Mutants (dev file / QE file failures)
- M1 errno hard-coded `EACCES` in the message: 0/10, 1/13 (ENAMETOOLONG). Killed by QE only.
- M2 step 4 refuses only on EACCES: 0/10, 1/13 (ENAMETOOLONG). Killed by QE only.
- M3 step 4 `statSync` for `lstatSync`: 0/10, 1/13 (dangling `.capdesk` symlink). Killed by QE only.
- M4 drop `ENOTDIR` from the go-on set: 0/10, 0/13. Survives; equivalent without a stat/lstat race.
- M5 step 5 not wrapped (throws): 2/10, 3/13.
- M6 refusal without `[]` entries: 6/10, 10/13.
- M7 step 5 before step 4: 1/10 (book 0100), 1/13 (book 0300).
- M8 history check before the listing: 2/10, 2/13 (`.git` with history at 0100; book 0300).
- M9 hint text changed: 6/10, 10/13.
- M10 step 4 back to swallowing `exists()`: 2/10, 5/13.
- M11 target check moved ahead of the dispatch check: 0/10, 1/13 (`--dispatch spawn` at 000). Killed by QE only.
- M12 Node's `err.message` in place of the errno (NFR-14 leak): 6/10, 10/13.
- M13 a listing failure taken as `BOOK_EXISTS`: 2/10, 3/13.

Result: 12 of 13 killed. 8 are killed by the dev file alone, and 12 with the QE file added.

## Test data and flaky risk
- Synthetic temp directories only (`tempDir()`).
- The ENAMETOOLONG target is built by probing: it nests directory names of up to 200 bytes until lstat of `<dir>/.capdesk` gives ENAMETOOLONG. That is about 4088 bytes on Linux.
- Flaky risk is low: the tests are deterministic, and modes are restored in afterEach before the helper's rmSync.
