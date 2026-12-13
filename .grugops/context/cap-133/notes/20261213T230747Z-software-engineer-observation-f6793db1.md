---
id: 20261213T230747Z-software-engineer-observation-f6793db1
kind: observation
by: software-engineer
at: 2026-12-13T23:07:47.109Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - R-123-1
  - R-133-1
  - NFR-15
  - 42c2ede1
  - 5f45e987
  - cap133-dev
supersedes: 
seal: sha256:f3135024c6315f8dbb244c701d0f8c312ed48b4288adec266dd14522064be33f
---

# CAP-133 dev: candidate 1c0c6359 (cap133-dev, software-engineer mid, task per routing 5f45e987, plan 42c2ede1)

Branch `grugops/ticket-to-pr-CAP-133`, worktree `/tmp/capdesk-cap133`, cut from local main f71365a0 (product tree = batch 46 633230d0; planning commits only on top). One commit, one new file, no `src` change, no existing test edit (0 E-lines): `test/core/positions/cap133-master-lifetime.test.ts` (162 lines).

## Mechanism (T1 passed, no BLOCKED exit)
T1 probe, scratch, in a vitest worker under `taskset -c 0`, Node v26.14.0 (at or above the 26.13.0 floor, R-133-1):
- (i) `v8.setFlagsFromString("--expose-gc")` then `vm.runInNewContext("gc")` returns a callable `gc` in the worker. No child needed.
- (ii) `v8.queryObjects(Marker, {format:"count"})` after `gc()`, in one synchronous call: base 0; a marker dropped inside the call 0; a marker kept in a local 1; kept via `globalThis` 1. `ExperimentalWarning: v8.queryObjects() is an experimental feature and might change at any time` prints once per worker.
- (iii) a plain `readHeads` wrapper through `vi.mock(..., importOriginal)` on `book/versions.js` is the one `store.ts` calls (its stack showed the real callers, e.g. `headSleeves`).

## The test
- `vi.hoisted` holds `TrackedMaster`, `TrackedEntries` (species = Array, so `map`/`filter` on the entries make plain arrays), the armed flag, gc and the recorded reads.
- `vi.mock` of `instruments/master.js` (importOriginal): a plain `readMaster` wrapper; armed, it calls the real one and puts the result on `TrackedMaster.prototype` and its `entries` on `TrackedEntries.prototype`. No `vi.fn`, no reference kept.
- `vi.mock` of `book/versions.js` (importOriginal): a plain `readHeads` wrapper; armed, when the frame above it (`stack.split("\n")[2]`) is `planScoped`, it runs `gc()` and records both counts, then calls the real `readHeads`. `expectHead` and the writer's own head reads are not counted.
- Fixture: `importBook` with a 1200-entry master of unique ids (written through `instruments set`, so ledgered); import of 3 rows (2 positions resolving by id, 1 cash row).
- Per mode (dry run, apply): the same import on two fresh copies of one book (`cpSync`), disarmed then armed. Asserts: exit 0 disarmed; at least 1 tracked master and at least 1 planScoped head read seen (a refusal at the master read cannot pass); every read counts `{master: 0, entries: 0}` (message: "readMaster's master (or its entries) is reachable at planScoped's head read"); the armed run's exit code, stdout (book path masked) and book state (file hashes, ledger text, commit count) equal the disarmed run's.
- Deviation from the plan: the git HEAD commit id is left out of the state compare, because it carries the wall-clock commit time and differs between two runs of the same import (first run showed only that difference). Everything else, including the ledger, is byte-equal. Declared timeout 60 s on each case.
- Helpers reused unchanged: `importBook`, `entry`, `csv`, `pos`, `cash`, `dryRun`, `apply`, `state` (test/helpers/import-book.ts), `tempDir`.

## Results (as run)
- New file alone, `taskset -c 0 npx vitest run <file> --maxWorkers=1`: 2 passed, 0 skipped. Lint of the file exit 0, prettier --check clean, `npm run typecheck` exit 0, `test/build/heavy-files.test.ts` 4 passed (the file spawns no child, is not on `HEAVY_TEST_FILES`, `vitest.config.ts` unchanged).
- Criterion 3, 20 runs alone under `taskset -c 0` (JSON reporter): 20 of 20 exit 0, 2 passed, 0 failed, 0 skipped. File wall time 3721 to 4796 ms (median about 4.0 s); per case 1766 to 2323 ms (dry run) and 1892 to 2533 ms (apply). Recorded, not asserted.
- Criterion 2, mutations in a throwaway detached worktree on 1c0c6359 (since removed; `import.ts` restored after each; nothing committed), the test fails on both modes each time with the named message:
  - (a) `(globalThis as ...).__keep = master` after `import.ts:335`: received `{master: 1, entries: 1}`.
  - (b1) `checkRows` result carries `keep: master.entries`: `{master: 0, entries: 1}`.
  - (b2) `checkRows` result carries `keep: () => master` (closure): `{master: 1, entries: 1}`.
  - (c) module-scope `let kept` assigned `master`: `{master: 1, entries: 1}`.
- Overlap: no `src` file touched, so no textual overlap with CAP-128 or CAP-023.
