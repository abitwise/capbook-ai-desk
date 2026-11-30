---
id: 20261130T090720Z-software-engineer-decision-9ae93bbc
kind: decision
by: software-engineer
at: 2026-11-30T09:07:20.251Z
verified_by: 
confidence: high
refs:
  - CAP-095
supersedes: 
seal: sha256:e69970c26e1e4b75cca4c924127798171efcb5e8176bb95f12a9ed55e439e398
---

CAP-095 engineer note (cap-095-dev, mid). Branch grugops/ticket-to-pr-CAP-095, head 6e2c412, based on fbe71ac as instructed (local main has since moved to 3a993f2, CAP-009 batch 20; I checked that main's tree holds no new skip, only or todo form and no new root branch beyond the ones handled here, so the guard stays green there). Plan followed T0 to T6 as written; no deviation except where listed under Deviations.

## Commits (plan order)
1. a0c98a8 test(build): T1 red. root-guard.test.ts (U1-U4, W1), root-guard-marker.test.ts, no-skip.test.ts (S1-S5).
2. 18f2007 test(helpers): T2. test/helpers/no-root.ts and the vitest.config.ts globalSetup order (guard first) plus comment.
3. c0b6a01 test: T3. 12 skipIf files, approval-qe uid branch and title, 3 comment-only edits, prettier on exactly those 13 files.
4. 4ea33c7 test(book): Q2. cap064-qe unreadable-lock test always asserts the non-root outcome.
5. 6e2c412 test(cli): T4. cap062-qe 1 MiB test gets { timeout: 30_000 }.

## Red evidence (commit 1, run with a no-globalSetup config as the plan says, npx vitest run on the 3 new files)
- root-guard.test.ts and root-guard-marker.test.ts: suite failed, "Cannot find module '../helpers/no-root.js'".
- no-skip.test.ts: 25 tests, 24 passed (S2 to S5), 1 failed (S1, the scan of test/): reported exactly the 20 skipIf file:line sites: cap008-doctor-qe:277, cap008-doctor-qe2:77, cap062-qe:349, cap087-qe:180, doctor-unsearchable:93,114,134,160, doctor:479,990, config-read:137, input-file:161, read-walk-errno:79,128, read-walk:187,364, read:143,156,241, cap015-qe:277.
- After commit 2 (guard wired): U1-U4 and W1 green, only S1 still red (20 hits). After commit 3: S1 green.

## Declared existing-test edits
Owner R5 (note 284624a9 item 3) covers items 1 to 13 and the Q2 item 17; the Orchestrator ruled Q1 (item 15) and Q2. Line numbers are at fbe71ac.
1-12 (skipIf removal and constant deletion; titles, bodies, assertions unchanged): `it.skipIf(isRoot)(` becomes `it(`, `describe.skipIf(isRoot)(` becomes `describe(`, and `const isRoot = process.getuid?.() === 0;` is deleted:
- test/cli/cap008-doctor-qe.test.ts: call 277, constant 273.
- test/cli/cap008-doctor-qe2.test.ts: describe 77, constant 46.
- test/cli/cap062-qe.test.ts: call 349, constant 41.
- test/cli/cap087-qe.test.ts: describe 180, constant 34.
- test/cli/doctor-unsearchable.test.ts: calls 93, 114, 134, 160, constant 36.
- test/cli/doctor.test.ts: calls 479, 990, constant 43.
- test/core/book/config-read.test.ts: call 137, constant 62.
- test/core/book/input-file.test.ts: call 161, constant 21.
- test/core/book/read-walk-errno.test.ts: calls 79, 128, constant 36.
- test/core/book/read-walk.test.ts: calls 187, 364, constant 99.
- test/core/book/read.test.ts: calls 143, 156, 241, constant 18.
- test/core/positions/cap015-qe.test.ts: call 277, constant 53.
13. test/cli/approval-qe.test.ts:982-1008. Title "a chmod 000 file is INPUT_FILE_UNREADABLE with EACCES for a non-root user, or is read when running as root" becomes "a chmod 000 file is INPUT_FILE_UNREADABLE with EACCES". Deleted `const isRoot`, `if (isRoot) { expect(code).toBe(0); } else {` and the closing brace. The 4 assertions (code 2; codeField equal; message contains EACCES; snapshot equal) are now unconditional and unchanged in text.
14. test/cli/cap062-qe.test.ts:170 (a 1 MiB argument test): added `{ timeout: 30_000 }` as the second argument; body, arguments and assertions unchanged.
15. Comment-only (Q1): test/cli/cap008-doctor-qe.test.ts:276 deleted the line "Skipped as root: root reads a mode-000 file (the criterion 18 platform skip)."; test/cli/cap008-doctor-qe2.test.ts:13-14 and test/cli/cap087-qe.test.ts:15-16 reworded to "The suite refuses to run as root (test/helpers/no-root.ts), so the chmod cases always run; every chmod/mode is restored in afterEach ...".
16. Prettier reflow of the 13 files (whitespace only; former describe.skipIf blocks re-indented, call heads joined). Reviewed with `git diff -w`: the only token changes are the ones above, plus prettier-forced reflow of 3 lines that a dedent made fit on one line (cap008-doctor-qe2 one array row, doctor.test.ts one expect line) and the 3-arg `it(` head for item 14. Raw HEAD~5..HEAD diff +872/-668, with -w +325/-121 (includes the 4 new files and the config).
17. (Q2, Orchestrator ruled in scope) test/core/book/cap064-qe.test.ts:469-491: title "an unreadable stale-looking lock: held and kept (as root it is readable, so it is broken)" becomes "an unreadable stale-looking lock: held and kept". Deleted the `readable` probe (try/accessSync(R_OK)/catch), the `if (readable) { expect(result).toMatchObject({ ok: true, warnings: [BROKEN] }); return; }` branch with its early return, and the now-unused `accessSync` import (line 8). Kept: chmod 000, applyChanges, expectHeld, expectNoLeak, chmod restore, lock text equal, no guard file. `constants` and `BROKEN` stay in use elsewhere. I did NOT run prettier on this file: it is not prettier-clean at fbe71ac (pre-existing reflow in runChild); the edit is hand-formatted to keep the diff to the declared lines. Also not prettier-clean at base, untouched: test/cli/escape-qe.test.ts, test/core/book/cap082-qe.test.ts.
Why each still proves the same claim: the body ran and asserted on every non-root run already; a root run is now refused by the guard instead of skipped or branched.
No assertion removed or loosened, no retry, no new skip/todo/only, no registry row, no src/. Out of scope and left as is (owner pending): `it.runIf(linux)` at doctor.test.ts and read-walk.test.ts; `.runIf(` is not a guard pattern.

## T0 and criterion 8 (5 alone runs each, no-globalSetup config, dist prebuilt, uid 1000, load 9.5 to 12)
- cap062-qe 1 MiB argument: 1105, 1007, 1015, 993, 1037 ms (max 1105; 4x = 4.4 s, so 30_000 kept; TL measured 941 at lighter load).
- cap062-qe V1 over the read bound: 196, 183, 210, 188, 185 (max 210) unchanged.
- git-read 2 MiB ledgered file: 141, 137, 148, 135, 151 (max 151) unchanged.
- approval 1048577-byte row: 62, 61, 65, 60, 52 (max 65) unchanged.
- read-walk 1 MiB hash: 10, 10, 10, 9, 9 unchanged.
- input-file 1048576 whole: 4, 4, 4, 5, 4; refuses 1048577: 2, 2, 2, 2, 2 unchanged.
- input-file.adversarial short reads: 4+2 ms in all 5 runs (two tests matched the title filter) unchanged.
All at or under 1000 ms except cap062:171 (1105 ms, which has the timeout), and all at or under 4.4 s at 4x, so no other test needed a timeout.

## T5 (criterion 9): 24 burn workers, each `timeout 280 node --max-old-space-size=4096 -e 'for(;;){}'`, then `npx vitest run test/cli/cap062-qe.test.ts` x5 (globalSetup rebuilds dist each run)
Other agents' gates were running on the host (load 6.7 to 14 before the burn, as ordered "do it anyway"); this made the burn windows heavier, not lighter.
- load average (1 min) at the start of each run, 1MiB test time, wall: run 1 12.57, 2224 ms, 16.6 s; run 2 16.79, 2633 ms, 17.4 s; run 3 19.14, 2468 ms, 17.6 s; run 4 21.46, 1916 ms, 14.6 s; run 5 22.39, 2360 ms, 15.6 s. After: 23.7.
- Each run: exit 0, 22 passed, 0 failed, 0 skipped. 5 of 5 green.
- Burn stopped: all 24 own pids gone; `ps` shows no for(;;) process.

## Gate (uid 1000, as run in the worktree)
- npm ci ok; npm run lint exit 0; npm run typecheck exit 0; npm run build exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 175 files passed, 3631 tests passed, 0 failed, 0 skipped, 0 todo (JSON report numPendingTests 0, numTodoTests 0). Coverage lines 98.85%.
- node scripts/check-licences.mjs: ok. node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- The 13 files plus cap064-qe plus test/build, run as a group: 662 passed, 0 skipped. Per-file counts: approval-qe 45, cap008-doctor-qe 16, cap008-doctor-qe2 16, cap062-qe 22, cap087-qe 24, doctor-unsearchable 8, doctor 41, cap015-qe 17, config-read 14, input-file 15, read-walk-errno 4, read-walk 19, read 26 (total 267, as the prototype), cap064-qe 34, new: root-guard 9, root-guard-marker 1, no-skip 25.
- `git grep -n -E "skipIf|isRoot" -- test`: only the guard's own regex/planted text and the isRootRun helper name (the old call sites and constants are gone).

## Deviations and notes
- Two small judgement calls on the new tests: the W1 timeout option is the 3-argument it(title, options, fn) form prettier produces; the guard file's header comment avoids every literal form (the guard scans itself, and S4 passes).
- Q5 from the TL stays UNKNOWN - verify: the uid of the hosted CI runners and `--import data:` on the Node 24.11.0 leg are answered by the PR's first CI run (verified here on Node 26.12.1).
- Not checked: W1 was not re-run with the guard deliberately unwired (the TL measured that); the full suite ran once, not repeated under load; the timeout test dist rebuild per run was not isolated from CPU contention.
