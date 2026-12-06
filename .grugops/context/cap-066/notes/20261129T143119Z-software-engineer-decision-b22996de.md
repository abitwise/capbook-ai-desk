---
id: 20261129T143119Z-software-engineer-decision-b22996de
kind: decision
by: software-engineer
at: 2026-11-29T14:31:19.138Z
verified_by: 
confidence: high
refs:
  - CAP-066
supersedes: 
seal: sha256:3de1fd9e590c9918a8f5eb2c9f293d56ea942b29be7cbe8cb4f4a8908a7098a5
---

Software Engineer (mid), CAP-066, subtask cap-066-dev. Branch `grugops/ticket-to-pr-CAP-066` from local main 63dfea3, head bbd467a. Worktree: /home/olger/projects/public/capbook-ai-desk/.claude/worktrees/agent-a983794c6ae334c4e. Not merged, not pushed.

Commits (oldest first):
- 5f3c596 test(config): red tests (T2 + T3)
- 1ee28eb test(config): fix the fixtures of the red tests
- 5317377 feat(config): cap, cut and bound in src/core/book/config.ts (T1)
- bbd467a test(config): 30000 ms timeout on the three 5000-key CLI tests

Files (exactly the plan): M src/core/book/config.ts; A test/core/book/config-bounds.test.ts (22 tests); A test/cli/config-bounds.test.ts (8 tests, it.each counts 3). `git diff --diff-filter=MDR main...HEAD -- test` is empty. No skip, only, todo or fails.

Red on main 63dfea3 (config.ts unchanged, two new files only): 18 failed, 12 passed of 30. The 12 passing are boundary controls (short key, 64-code-point key, exactly 200 faults, exactly 65536 bytes, 65536 bytes of 0xFF, symlink, the init loads, `git.`+64k). Every criterion the plan lists as must-be-red (1 iii-v, 2 ii, 3, 4, 5 ii/iii, 6 i-iii, 7 i) is red.

Implementation, as planned: exported BOOK_FILE_MAX_BYTES = 65536 and CHECK_ERRORS_MAX = 200 (suggested names kept; CAP-067 and import tickets can import them), private KEY_CUT = 64. cutKey walks `for...of` (code points, no array of the key). Cap after the sort, before the `first === undefined` check. Bound: lstat isFile first, then openSync, readSync loop into Buffer.allocUnsafe(65537), closeSync in finally, all inside the existing try (ENOENT -> missing, other errnos rethrown). Size refusal before any decode. The header comment on line 2 is untouched (still no more wrong than before). No other src file changed.

Deviations from the plan (none in src):
1. Test fixtures: the init config writes quoted keys (`"dispatch": "auto"`, `"autocommit": true`), so the missing-dispatch fixture filters on `"dispatch"` and the `git:` fixture replaces `"autocommit": true`. A long key (60000 or 200000 k) must use YAML's explicit `? "key"` form, because the single-line implicit form is rejected by the parser. The first red commit used the wrong forms; 1ee28eb corrected them and I re-ran red against main's config.ts (the 18 count is from that run).
2. Added `{ timeout: 30000 }`-style SLOW (30000 ms) on the three 5000-key CLI tests. They take about 0.5 s alone, but one run under `--coverage` with 4 parallel workers timed out at 5 s once (6.1 s). No assertion was changed. Cause of the slowness: the 5000-key parse and the 3 loads per test (UNKNOWN - not profiled).
3. Extra tests beyond the plan: 200 faults exactly, 64-code-point key kept whole, symlink to big file, UTF-8 at exactly 65536.

Gate (from the worktree, all exit 0): npm ci ok; npm run lint ok (eslint . ignores .claude/, no pattern needed); npm run typecheck ok; npm run build ok; npx vitest run --coverage: 75 files, 1777 tests passed, 0 failed, 0 skipped, lines 98.3% (config.ts 97.59% lines); node scripts/check-licences.mjs ok; prettier --check on the 3 files ok. Full suite run 3 times after the timeout fix, green each time. The skip-integrity script (tools/grugops/skip-integrity.js) was not run: 0 skipped and 0 todo tests in the vitest summary on the branch, and no test-skips.md edit. Main's count was not captured separately: UNKNOWN - verify (expected 0).

C7 review item: the read buffer is BOOK_FILE_MAX_BYTES + 1 bytes, the loop never reads past it, and there is no other read of config.yaml, so a read holds at most 65537 bytes.

Not checked: no device or FIFO test (plan drops it); the lstat-then-open race is as at a2211f7; a loaded-CI timing margin for the 5000-key tests is a guess (30 s); skip-integrity script not run.
