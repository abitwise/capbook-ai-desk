---
id: 20261208T113908Z-software-engineer-observation-851c9f20
kind: observation
by: software-engineer
at: 2026-12-08T11:39:08.670Z
verified_by: 
confidence: high
refs:
  - CAP-123
  - 7adc1655
supersedes: 
seal: sha256:5e8ff38fc09362baba109a62e0416cb37356c361640a5ea283651a0ffbf49114
---

Software Engineer (mid) build of CAP-123, task cap-123-dev, plan 7adc1655. Branch grugops/ticket-to-pr-CAP-123 in /tmp/capdesk-cap123, from local main 74731f71 (code tip 63f6f409). Candidate SHA bda7fcb34497a26cb17fbf1fb9a4ba687a7b6b6e (one commit, clean worktree, nothing pushed or merged). Node v26.12.1 linux.

## Files changed (2, tests and config only; no src change, no existing test edited)
- test/cli/positions-import-heap.test.ts (new, 578 lines): describe "criterion 1, byte case" (1 test) and describe "criterion 2, and criterion 1 P4 case" (1 test).
- vitest.config.ts: O-11, one line.

## O-11 exact diff (needs the owner's sign-off by name before merge; presented unchanged)
vitest.config.ts, HEAVY_TEST_FILES, after :13 `  "test/cli/positions-diff-heap.test.ts",` insert as new :14:
  +  "test/cli/positions-import-heap.test.ts",
Context: :13 positions-diff-heap, :14 NEW, :15 prices-heap (was :14). No other line moves. Same commit as the new file. The heavy-files guards (test/build/heavy-files.test.ts) pass.

## What the file does
- Builder child (node --max-old-space-size=4096, 600 s kill timer) from dist: places each head through storeScopedVersion, writes the import CSVs, then reads the head back and builds each import's version with the core's buildScoped, serializeVersion and parseWork. The vitest worker never parses a 16 MiB version. Nothing committed; no fixture file.
- Byte case (criterion 1): head = 3 accounts of long position rows (51183 rows, 16020738 bytes, count 61576299, at most the limit and in budget); import = account Z, 17000 cash rows, CSV 816072 bytes (at most 1048576); built version 17533783 bytes (over 16777216), count 71045571 (in budget, so only the bytes bind). Dry run, then apply with --expect-head and --approval, each in a 1536 MiB child from dist: exit 2, exactly 1 error toStrictEqual {code VERSION_TOO_LARGE, message "the new version would be larger than 16777216 bytes", hint}, data toStrictEqual {}, stderr empty; state (file hashes, HEAD, commits, git status, ledger text) equal before and after; no .capdesk/lock.
- Dense case (criterion 2 and criterion 1 P4 case, one test): master at its bound written by the parent (205676 canonical minimal entries, 13780292 bytes, count 144178891; the test asserts count at most PARSE_WORK_MAX, one more entry over it, bytes at most 16777216), recorded with recordHandEdit after the head is built. Head: 241258 distinct cash rows (one-character accounts a..n, 14 accounts), 14235172 bytes, count 134388234, built with 14 storeScopedVersion calls. Import (a): new account Z, 1 position row (master id I00000, EUR) plus 17575 cash rows (CSV 316454 bytes), built 15272256 bytes, count 144178656. (b): (a) plus 1 cash row, built 15272315 bytes (inside the byte bound), count 144179213; PARSE_WORK_MAX = 144179200. The test asserts (a) <= PARSE_WORK_MAX < (b) with the core's counter.
  - Order: (b) dry run, (b) apply (both exit 2, message "the new version would need more parse work than the read limit allows", same hint, data {}, book byte-identical, ledger unchanged, no lock; this is criterion 2 (b) and criterion 1 P4 case, asserted once), then (a) apply: exit 0, data.id equals the id the builder predicted from the same CSV hash, file size equals predicted bytes, ledger +1 line, no lock, and a separate 1536 MiB read-back child reads and parses the head (head id, accounts = head + 1, 1 position, cash = head cash + 17575).
  - Every child: signal null and status 0 asserted (a heap abort is SIGABRT or 134 and fails the test). maxRSS (taken right after run() returns) and wall time recorded with console.log and annotate, never asserted.
- Open points: dry run needs no own criterion 2 child (plan section 4); master shape = canonical minimal block entries sized with mostEntriesWithin.

## Red / green evidence (each mutation made in src in the worktree, run, then `git checkout -- src`; the final tree is clean)
Green on the unmutated candidate: 2 of 2 pass in the single-file run (238 s, 290 s earlier run) and in the gate.
- M1 criterion 1 byte case: store.ts `bytes.length > VERSION_FILE_MAX_BYTES` changed to `> VERSION_FILE_MAX_BYTES * 2`. Byte-case test FAILS: `expected +0 to be 2` (the dry run returns 0, no refusal).
- M2 criterion 1 P4 case and criterion 2 (b): store.ts P4 line `> PARSE_WORK_MAX` changed to `> PARSE_WORK_MAX * 2`. Criterion 2 test FAILS at the (b) dry run: run() exit 1, stderr holds `TypeError: storeScopedVersion: the built version does not fit position version schema 1` (the over-budget version reaches the self-parse).
- M4 criterion 2 (a): same line changed to `> PARSE_WORK_MAX - 1000`. (b) refusals pass, (a) apply returns 2: FAILS `expected 2 to be +0`.
- M3c F-074-1, heap abort detection: import.ts checkRows keeps 24 structuredClone copies of the read master in a module variable. FAILS at the (b) dry run: child signal SIGABRT, `expected 'SIGABRT' to be null`. So the file does catch a heap abort.
- FINDING (not a blocker; UNKNOWN - verify for NFR-15 sensitivity): M3 (the master `keptMaster = master`, i.e. the returned entries kept live) and M3b (4 clones kept live) both PASS at 1536 MiB (maxRSS 1550 and 1608 MiB; no abort). The master returned by readMaster is only the entries (size not measured, UNKNOWN - verify), not the parsed document or the text. Security/NFR d3275519 measured the correct code completing at 1216 MiB and a kept master (string retention) aborting at 1280 and 1344, so the 1536 MiB child has about 300 MiB of margin and is not a sensitive detector of a small retention. F-074-1 stays proved by the line review (import.ts :439 return, :466 checkRows returns before :472 planScoped, head read store.ts :77 to :87) plus Security's probe; this file is the durable at-the-limit evidence and catches a retention of roughly 24 master copies (several hundred MB). Test not loosened or edited for this.

## Timings (this machine; the Orchestrator's other engineer (CAP-129 dev) was running tests at the same time, so wall times are inflated and noisy)
- Builder, byte case: 16.1 to 16.4 s. Builder, dense case: 139 to 140 s measured (three runs: 139127, 140204 ms in the gate). Kill timer set at 600 s (about 4.3 times the measured dense build), per-test timeouts built from it: byte test 600+2x120+180 = 1020 s, dense test 600+4x120+180 = 1260 s.
- Children (1536 MiB, 120 s SIGKILL timer each): byte dry run 4.0 s, maxRSS 1079 to 1082 MiB; byte apply 3.8 to 4.0 s, 1080 to 1082 MiB; P4 dry run of (b) 16.7 to 17.1 s, 1428 to 1489 MiB; (b) apply 16.4 to 17.3 s, 1420 to 1441 MiB; (a) apply 24.6 to 24.9 s, 1494 to 1498 MiB. maxRSS includes more than the V8 heap; none aborted.
- The heavy file alone: 238 s (verbose single-file run, light-project config), 290 s first run.

## Gate in the worktree at bda7fcb3, unfiltered, CI order, all exit 0
1. `npm run lint` 0.
2. `npm run typecheck` 0.
3. Gate vitest (CAP-099 form, kill bound 1500 s, rm -rf dist coverage first): exit 0. 318 files, 8772 of 8772 passed (base 8770, plus 2). Vitest wall 924.62 s (shell time 15 m 25 s), well under the 1500 s bound and the 1300 s flag. N = numPendingTests + numTodoTests = 0, no guard line.
4. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings, exit 0.
5. `npm run build` 0.
6. `node scripts/check-licences.mjs`: ok (package-lock.json), exit 0.
7. `npm test` alone: exit 0, 318 files, 8772 of 8772, duration 1044.48 s (shell 17 m 25 s; the box was loaded by the parallel CAP-129 run; still under 1500 s but only an unloaded run says what this costs).
Scratch: /tmp/claude-1000/s/303344377090/scratchpad/cap123-dev/ (vitest.json, gate-*.log, mut*.log).
`git status` empty at bda7fcb3.

## Wall-time risk for the Orchestrator
Gate vitest 925 s (plan: last gate 793 to 822 s, so about +100 to +130 s for this file's 4 minutes spread over 2 heavy workers). `npm test` alone read 1044 s under load. Neither passed 1300 s. Raise it with the owner if an unloaded gate ever does.

## Owner items and blockers
- Owner item O-11 (above): needs the owner's sign-off by name before merge.
- No blocker. No existing test edited. No src change. The ticket's Size line and Tech Lead plan section are stale (plan 7adc1655 section 5); no criterion changed.

Not checked: the 1536 MiB margin on macOS and on Node 24 (NFR-15 targets; this ran on Node v26.12.1 Linux only); the dense head build is 140 s on this machine and was only run alongside another test job, so a slower hosted runner could approach the 600 s builder timer (raise the timer, never the test's scope).
