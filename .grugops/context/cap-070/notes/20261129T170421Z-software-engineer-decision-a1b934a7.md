---
id: 20261129T170421Z-software-engineer-decision-a1b934a7
kind: decision
by: software-engineer
at: 2026-11-29T17:04:21.536Z
verified_by: 
confidence: high
refs:
  - CAP-070
supersedes: 
seal: sha256:de3f3a844e4547881eba55bb12b0d403941da2502510d2639b6316f66d4049f5
---

Software Engineer (mid) hand-off for CAP-070 (subtask cap-070-dev), 2026-11-29. Implemented per Tech Lead plan e6862c54, tasks T1-T4. Not pushed, not merged; the board, tickets and queue are untouched.

## Branch and commit
- Branch `grugops/ticket-to-pr-CAP-070`, one commit on top of local main 28face5: a35af3c `fix(core): open config.yaml with O_NOFOLLOW|O_NONBLOCK and fstat so a swap after lstat is refused (CAP-070)`.
- Files (2 only): `src/core/book/config.ts` (+26/-2), new `test/core/book/config-race.test.ts` (255 lines). `git diff --stat 28face5 HEAD` lists nothing else; every existing test file is byte-unchanged; no skip, todo or only; `.grugops/test-skips.md` not edited.

## T1 change (loadConfig only, plus the node:fs import)
- `lstatSync(file).isFile()` stays first. `openSync(file, O_RDONLY | O_NONBLOCK | O_NOFOLLOW)` runs in its own try: ELOOP returns `fileFault("the config file is not a regular file")`, every other error is rethrown to the existing outer catch (ENOENT gives `missing`, the rest is rethrown).
- Inside the existing try/finally (closeSync in finally), `fstatSync(fd).isFile()` is checked before the read loop; a non-regular result returns the same fault. The 65536 bound, cut and cap are untouched.

## Criteria against tests (test/core/book/config-race.test.ts)
- Criterion 1 (symlink swap to an outside file holding `secret_from_outside_the_book`): test "criterion 1: a symlink to an outside file is refused ...": result toEqual exactly one `CONFIG_INVALID` / `.capdesk/config.yaml` / `the config file is not a regular file` (no line or field); `JSON.stringify(result)` lacks the secret; no throw; outside file bytes equal before; the one recorded open has O_NOFOLLOW and O_NONBLOCK and neither O_WRONLY nor O_RDWR.
- Criterion 2 (FIFO swap): describe "criterion 2": a child process (`node --input-type=module -e`, execFileSync timeout 10 s, SIGKILL, per-test timeout 20 s) wraps `fs.lstatSync` (real call, then a one-shot rename of a mkfifo FIFO over config.yaml), calls `syncBuiltinESMExports()`, then imports built `dist/core/book/config.js` and times `loadConfig`. Asserts swapped is true, elapsed < 5000 ms, and the result equals the criterion-1 problem.
- Extra cases from the plan: dangling-symlink swap (refused, not `missing`); in-process FIFO swap (1 open, closes === opens, 0 bytes read, which covers the fstat branch in coverage); directory swap (closes === opens); other errno (EIO rethrown); regular config unchanged (`ok: true`, 4 keys, 1 open, 1 close); missing config still `the config file is missing`.
- Criterion 3: every CAP-066 test and all other `loadConfig` callers pass unedited (full suite below); lint, typecheck, build, tests, licences, prettier and skip check exit 0.

## Red first (T4 mutation proof)
Test file written and run against the unchanged f817566 `config.ts` (git showed no src diff) with `npx vitest run test/core/book/config-race.test.ts --coverage.enabled=false`: 5 failed, 3 passed (the 3 passes are the intended no-regression guards: EIO rethrow, regular load, missing).
- criterion 1 fails: the result is `field: secret_from_outside_the_book`, `message: unknown key` instead of the refusal (the Security probe result).
- dangling symlink fails: received `the config file is missing`.
- in-process FIFO swap fails: the mock throws `blocking open of a FIFO` (open without O_NONBLOCK).
- directory swap fails: `EISDIR: illegal operation on a directory, read`.
- criterion 2 child fails: `spawnSync node ETIMEDOUT` after 10036 ms (killed at 10 s).
Green run on the fix: the same file plus config.test.ts, config-bounds.test.ts and config-bounds-qe.test.ts: 71/71 passed.
First draft of the test mock threw ENOENT on the lock file in makeBook, and the directory swap hit ENOTDIR on a rename over a file; both were test-seam bugs fixed before the red run above (watch only the config path; rmSync before rename in the hook).

## Gate (in the worktree, after npm ci)
- `npm run lint`: clean. `npm run typecheck`: clean. `npm run build`: clean.
- `npx vitest run --coverage`: exit 0, 80 files / 1886 of 1886 tests passed (main was 1878 at f817566; +8 new). Coverage All files 97.83 stmts / 94.15 branch / 100 funcs / 98.41 lines; config.ts 98.87 / 93.61 / 100 / 100 (uncovered lines 133, 145 are pre-existing). The known test in contract-qe-r2.test.ts passed at 2942 ms, so no re-run was needed. Full suite run once.
- `node scripts/check-licences.mjs`: ok. `prettier --check` on both changed files: clean. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings, exit 0. JSON reporter shows numPendingTests 0 and numTodoTests 0, so N = 0.
- Skip count before/after: not separately run before the change; the registry is empty and the post-change count is 0, equal to the registry.
- Lint did not pick up worktree folders, so `--ignore-pattern '.claude/'` was not needed.

## Deviations from the plan
- The in-process mock counts opens, closes and bytes only for the watched config path (makeBook opens a lock file first); the hook does `rmSync(path)` then `renameSync` after the real lstat, so a directory can be swapped in. Both are test-seam details. The swap still happens after the real lstat returned a regular file.
- One commit holds the fix and the tests, so no intermediate commit has a red test; red evidence is the run above.

Not checked: macOS (CI legs only), including `syncBuiltinESMExports` behaviour there (UNKNOWN - verify). Windows is not in the matrix; the open flags would reduce to O_RDONLY and mkfifo does not exist, so no skip was added. A /dev/zero swap was not tested (CAP-066 bound covers it). Security/NFR re-check of R-066-2 and QE challenge of the mutation proof are still to run.
