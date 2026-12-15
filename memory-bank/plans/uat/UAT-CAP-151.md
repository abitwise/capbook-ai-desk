# UAT-CAP-151: the four calibration test files count each boundary once, in a plain child, about 500 s faster (CAP-150 Part A), owner acceptance pack

- Ticket: CAP-151 (memory-bank/plans/tickets/CAP-151.md), Part A of CAP-150. 7 criteria. Size M, P1. In Review, waiting for a Ready for UAT slot (4/4 full on 2026-12-15). This pack is drafted ahead of that slot.
- Candidate: `d32c371081bcc54ab02cda4c50219ac98326a78f` on `grugops/ticket-to-pr-CAP-151`, worktree `/tmp/capdesk-cap151`. It is one commit on base `aadbce40e6adf919419d6e95a8e7c72da1885510`, changing 4 test files under `test/core/model/` (+352 -101). `grugops/qe-CAP-151` points at the same commit: QE added no test.
- Base and main: local `main` (`0206dfcb` on 2026-12-15) has moved since the base by 33 code and test files. None of them is under `src/core/model/`, and `vitest.config.ts` gained one heavy-file entry. A trial merge onto `main` is clean (`git merge-tree --write-tree`, exit 0, UAT Planner 2026-12-15).
- Gate: **PASSED at the candidate d32c3710** (gate-cap151, Orchestrator note 2a960fd4): single run, 9396/9396 in 365 files, N=0, coverage 98.18/94.5/99.12/98.75. It ran on the base tree, not on today's `main` (see L5).
- E-lines: **A-E1 to A-E4 are already signed by you** (chat 2026-12-14, "signing these, Olger", Orchestrator note 49163123). Nothing new is asked to be signed here. One owner question stays open: E-QE151-1 (L1). The Orchestrator answered it as option (a) under your delegation, and you may overrule.
- Accepting human: the owner, Olger Oeselg. No agent signs this pack.
- Written by the UAT Planner on 2026-12-15 (task `uat-prep3`). The pack note carries the refs `UAT-CAP-151`, `CAP-151` and `CAP-150`.
- Rehearsal: see "Rehearsal record" at the end. In short, U1 to U4 (git and log reads) were rehearsed in `sh` (dash) and bash, and their expected lines are copied from that run. U5 runs a heavy test file under the suite lock and was **not rehearsed: suite lock held**.
- Time for you: about 10 minutes, plus about 30 seconds for U5's test file and the `tsc` build before it.

## Goal

The full test run on one core takes about 39 minutes. Four calibration files took 987 s of it at batch 47. They check that the YAML parse-work budget (ADR-0001 P4) matches real memory use. For each shape they find the largest input that fits the budget, then parse that input in a child limited to 1536 MiB and check the pinned result.

Before CAP-151, the test process itself searched for that largest input. It counted each boundary text about 4 times, under coverage measurement, which is about 2.4 times slower. Now a separate plain child process does the search once, with no coverage, from the built `dist/`, under a 50-second kill timer. It hands back n, the byte count and the counts of n and n + 1. The test then asserts the same boundaries on those values: n fits, and n + 1 is over the budget or over 16777216 bytes. The at-budget 1536 MiB children are unedited.

What it buys you:

| File (`test/core/model/…`) | Tests | Base | Candidate |
|---|---|---|---|
| `parse-work-calibration-p4b-2.test.ts` | 33 | 467.9 s | 232.3 s |
| `parse-work-calibration-p4b.test.ts` | 29 | 357.6 s | 167.0 s |
| `parse-work-p4b-qe.test.ts` | 15 | 162.9 s | 101.9 s |
| `parse-work-calibration.test.ts` | 4 | 43.2 s | 25.3 s |
| Total | 81 | 1031.5 s | 526.5 s (505 s saved) |

These are vitest's own file times, one file alone on one core with coverage, base then candidate under one lock hold (U4). The process wall times in note 09f4ea02 say 1047 s to 539 s, so 508 s saved. The ticket asked for at least 207 s and estimated 415 s.

You are judging three things. Is the calibration evidence the same as before: the same shapes, the same n, the same bytes, the same pinned results? Is the time saved? Did nothing outside the four files change?

## Entry criteria (all met on 2026-12-15 unless marked)

- [x] BA/PM cut (cap150-split) and Tech Lead plan 92542267 (mid, sum 5). Orchestrator b2e41cd1 let it start before CAP-150's OQ-150-1.
- [x] Engineer `d32c3710` (notes 8ea6aaf9, 02d382ef): lint, typecheck and build exit 0. The heavy-files guards pass 7/7. The diff and the deviations from the plan are recorded.
- [x] You signed A-E1 to A-E4 on 2026-12-14 (note 49163123).
- [x] Measurement under the suite lock (Orchestrator 09f4ea02): every file faster, 508 s saved, slowest counting child 2953 ms.
- [x] Gate at the candidate passed (above).
- [x] QE/E2E PASS_WITH_GAPS (notes 541aebd2, 52010d6e, 699b8b3d, 19267a52). n and bytes are identical in all 80 calibration lines, base against candidate. 11 counting-child mutants were killed, and M7 is equivalent. HP1, HP3 and HP4b went red at base and candidate alike. G1 is LOW, accepted with option (a). G2 and G3 are INFO.
- [ ] You run this as a normal user, **not as root** (the suite refuses root, CAP-095), on Linux with Node 26.13.0 or later, git and a POSIX shell. The worktree `/tmp/capdesk-cap151` must still be present. Write your shell down (`ps -p $$ -o comm=`).
- [ ] The measurement and gate logs that U3 and U4 read still exist under `/tmp/claude-1000/s/316987055407/scratchpad/` (`m151/` and `b46/gate-gate-cap149`, `b46/gate-gate-cap151`). That is a session scratch folder, and a reboot or a clean-up can remove it. If it is gone, U3 and U4 cannot be re-shown, and you rely on notes 541aebd2 and 09f4ea02 (L8).
- [ ] The suite lock is free for U5. U5 takes it itself and stops if it is held.

## Test users and data

No test user and no book: these are test files. Their inputs are synthetic YAML texts built inside the test. U3 and U4 read existing logs and JSON files and write only to a `mktemp -d` folder, which they delete. U5 runs one calibration file in the worktree. vitest rebuilds `dist/` there, which git ignores, and the file's children write nothing outside their temporary folders.

## Pass rule

A step passes when you see every listed line. These are fails:

- a file, commit or count different from the list;
- `DIFFERENT` in U3;
- a test that fails or is skipped;
- in U5, an n or byte count different from the list;
- anything you would not want, even if it matches. Say which line, and why.

`maxRSS` and `wall` numbers in U5 differ on every run. They are recorded, never asserted (ADR-0001 gf-arch72), and only n and bytes must match.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too.

### U1 Setup: the candidate, untouched (entry)

```sh
cd /tmp/capdesk-cap151
git rev-parse HEAD
git status --porcelain | wc -l | tr -d ' '
[ "$(id -u)" != 0 ] && echo "not root"
node -v
if [ -d /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock ]; then echo "suite lock held"; else echo "suite lock free"; fi
```

Expected:

```
d32c371081bcc54ab02cda4c50219ac98326a78f
0
not root
v26.14.0
suite lock free
```

`node -v` may print another 26.x version, and that is fine. `suite lock held` is fine for U1 to U4, which do not run tests.

### U2 Only the four files change, and the harness rules hold (criteria 3, 4 and 6)

```sh
git diff --name-only aadbce40 HEAD
git diff aadbce40 HEAD -- src scripts vitest.config.ts package.json package-lock.json .github test/helpers | wc -l | tr -d ' '
git diff aadbce40 HEAD | grep -E '^\+.*(COUNT_KILL_MS = |timeout: 50_000)'
git diff aadbce40 HEAD | grep -cE '^-.*(258835|KILL_MS = |180_000|240_000|1536)'
git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" aadbce40 -- test/ | wc -l | tr -d ' '
git grep -nE "max[-_]?(old[-_]?space|heap)|space_size|heap_size|resourceLimits" HEAD -- test/ | wc -l | tr -d ' '
```

Expected:

```
test/core/model/parse-work-calibration-p4b-2.test.ts
test/core/model/parse-work-calibration-p4b.test.ts
test/core/model/parse-work-calibration.test.ts
test/core/model/parse-work-p4b-qe.test.ts
0
+const COUNT_KILL_MS = 50_000;
+const COUNT_KILL_MS = 50_000;
+          timeout: 50_000,
+const COUNT_KILL_MS = 50_000;
0
63
67
```

What to judge:

- Only the four calibration files change (A-E1 to A-E4). `0` means no product code, test helper, vitest config, package or CI file changed.
- Each file gains one 50-second kill timer for its new counting child.
- `0` removed lines touch a pinned value (`258835`, the writer-cash rows), an existing kill timer, the 180 s or 240 s timers, or the 1536 MiB cap.
- The heap-cap grep (gf-arch75) goes from 63 to 67, one new `--max-old-space-size=4096` line in each of the four files and none elsewhere.

### U3 The calibration evidence is unchanged (criteria 3 and 4)

This reads the logs of the per-file measurement (base against candidate) and of two full gates: gate-cap149 on the base tree and gate-cap151 on the candidate. From each line `CAP-103 calibration shape …` or `CAP-094 calibration shape …` it keeps only the shape, n and bytes, then compares.

```sh
S=/tmp/claude-1000/s/316987055407/scratchpad
T=$(mktemp -d)
cal() { grep -h -E '^CAP-(103|094)' "$1" | sed -E 's/(, node v|: maxRSS).*//' | sort -u; }
for f in parse-work-calibration-p4b-2 parse-work-calibration-p4b parse-work-p4b-qe parse-work-calibration; do cal "$S/m151/$f-base.log" > "$T/b"; cal "$S/m151/$f-cand.log" > "$T/c"; if cmp -s "$T/b" "$T/c"; then echo "$f: $(wc -l < "$T/c" | tr -d ' ') lines, n and bytes identical"; else echo "$f: DIFFERENT"; fi; done
cal "$S/b46/gate-gate-cap149/vitest.log" > "$T/b"; cal "$S/b46/gate-gate-cap151/vitest.log" > "$T/c"
if cmp -s "$T/b" "$T/c"; then echo "full gates: $(wc -l < "$T/c" | tr -d ' ') lines, identical"; else echo "full gates: DIFFERENT"; fi
grep writer-cash "$T/c"
grep -h 'counting child' "$S/b46/gate-gate-cap151/vitest.log" | grep -o 'wall [0-9]*' | awk '{ if ($2 > m) m = $2 } END { print NR " counting children, worst wall " m " ms" }'
rm -r "$T"
```

Expected:

```
parse-work-calibration-p4b-2: 33 lines, n and bytes identical
parse-work-calibration-p4b: 29 lines, n and bytes identical
parse-work-p4b-qe: 14 lines, n and bytes identical
parse-work-calibration: 4 lines, n and bytes identical
full gates: 96 lines, identical
CAP-103 calibration shape writer-cash, n 258835, 15336125 bytes
77 counting children, worst wall 3028 ms
```

What to judge:

- Every shape finds the same largest input (n) of the same size (bytes) as before CAP-151, in the single-file runs and in the full gate. The full gate also holds the calibration lines of other files, hence 96.
- The writer-cash row count `258835` is unchanged.
- The worst counting child took 3 seconds. The ticket's stop limit was 25 s, half of its 50-second timer.

### U4 The time saved (criteria 1 and 2)

```sh
node -e 'const fs=require("fs"),d=process.argv[1];let tb=0,tc=0;for(const f of ["parse-work-calibration-p4b-2","parse-work-calibration-p4b","parse-work-p4b-qe","parse-work-calibration"]){const r=(s)=>{const j=JSON.parse(fs.readFileSync(d+"/"+f+"-"+s+".json","utf8"));const t=j.testResults[0];return {s:(t.endTime-t.startTime)/1000,p:j.numPassedTests,n:j.numTotalTests,k:j.numPendingTests+j.numTodoTests}};const b=r("base"),c=r("cand");tb+=b.s;tc+=c.s;console.log(f+": base "+b.s.toFixed(1)+" s, candidate "+c.s.toFixed(1)+" s, tests "+b.p+"/"+b.n+" and "+c.p+"/"+c.n+", skipped "+(b.k+c.k))}console.log("total: base "+tb.toFixed(1)+" s, candidate "+tc.toFixed(1)+" s, saved "+(tb-tc).toFixed(1)+" s")' "$S/m151"
```

Expected:

```
parse-work-calibration-p4b-2: base 467.9 s, candidate 232.3 s, tests 33/33 and 33/33, skipped 0
parse-work-calibration-p4b: base 357.6 s, candidate 167.0 s, tests 29/29 and 29/29, skipped 0
parse-work-p4b-qe: base 162.9 s, candidate 101.9 s, tests 15/15 and 15/15, skipped 0
parse-work-calibration: base 43.2 s, candidate 25.3 s, tests 4/4 and 4/4, skipped 0
total: base 1031.5 s, candidate 526.5 s, saved 505.1 s
```

What to judge: every file is faster on its own, with the same test count (33, 29, 15, 4) and 0 skipped, and the saving is well over the 207 s floor. In the full gate the three big files went from 386.6, 352.2 and 167.4 s (gate-cap149) to 273.7, 165.4 and 99.0 s (gate-cap151).

### U5 Run the smallest calibration file yourself, under the suite lock (criteria 2, 3 and 4)

This is a heavy file (on `HEAVY_TEST_FILES`), so AGENTS.md asks for the suite lock. The block takes the lock, writes your name as its holder, runs the file on one core, and releases the lock at the end. If someone else holds the lock, it prints `suite lock held, stop: …` and does nothing. Then run it later. Never remove someone else's lock.

```sh
sh -c 'L=/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock; mkdir "$L" 2>/dev/null || { echo "suite lock held, stop: $(cat "$L/owner")"; exit 3; }; trap "rm -r $L" EXIT; trap "exit 130" INT TERM; printf "context owner UAT-CAP-151\npid %s\nstart %s\n" $$ "$(date -u +%FT%TZ)" > "$L/owner"; taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/core/model/parse-work-calibration.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E "^CAP-(151|094)|Test Files |Tests "'
git status --porcelain | wc -l | tr -d ' '
```

Expected (**not rehearsed: suite lock held**; the lines below are from the candidate's measurement log, and `<…>` varies):

```
CAP-151 counting child, shape [[:],...], n 497169: maxRSS <…> MiB, wall <…> ms
CAP-094 calibration shape [[:],...], n 497169, 1988678 bytes, node v26.14.0 linux: maxRSS <…> MiB, wall <…> ms
CAP-151 counting child, shape [[""],...], n 497169: maxRSS <…> MiB, wall <…> ms
CAP-094 calibration shape [[""],...], n 497169, 2485847 bytes, node v26.14.0 linux: maxRSS <…> MiB, wall <…> ms
CAP-151 counting child, shape - ? "", n 649455: maxRSS <…> MiB, wall <…> ms
CAP-094 calibration shape - ? "", n 649455, 4546185 bytes, node v26.14.0 linux: maxRSS <…> MiB, wall <…> ms
CAP-151 counting child, shape - - -, n 480597: maxRSS <…> MiB, wall <…> ms
CAP-094 calibration shape - - -, n 480597, 2883582 bytes, node v26.14.0 linux: maxRSS <…> MiB, wall <…> ms
 Test Files  1 passed (1)
      Tests  4 passed (4)
0
```

What to judge:

- Each shape's counting child and its 1536 MiB at-budget child agree on n. The n and bytes equal the base's (U3).
- The 4 tests pass. A counting child's wall is about 0.5 to 1.6 s in the measurement, against its 50 s timer. Its maxRSS is under 100 MiB, and the at-budget child's is about 1.3 GiB.
- The worktree is still clean (`0`).
- The line order can differ, and on macOS leave out `taskset`.

## Criteria coverage

- Shown by a scenario:
  - criterion 1, speed: U4, file times, every file faster, 505 s saved. The process wall times are in note 09f4ea02;
  - criterion 2, test counts: U4 (33, 29, 15, 4, skipped 0) and U5;
  - criterion 3, calibration kept: U3 (n and bytes identical in all 80 lines and in both full gates, `258835` kept) and U2 (no pin removed);
  - criterion 4, harness kept: U2 (no `test/helpers`, no `vitest.config.ts`, four 50 s timers, heap-cap grep 63 to 67) and U3 (worst counting child 3028 ms, under 25 s);
  - criterion 6, E-lines: U2 (only the four files) and your signatures on record.
- On evidence only:
  - criterion 5, faults still caught: HP1 (a child reporting n + 1 turns red), HP3 (the budget made 4x larger turns red at base and candidate), HP4b (the alias check skipped turns red at base and candidate), the predicate-level mutants M1 to M12, W1 and W2, and the product mutant PM1 (QE 52010d6e, 699b8b3d). See L1 for the one survivor;
  - criterion 7: lint, typecheck and build exit 0 (engineer). The gate is 9396/9396, N=0, coverage lines 98.75%. `src/core/model/yaml.ts` line coverage is unchanged, 99.62/95.71/100/99.6 in both gates (QE 541aebd2).
- Open until you push: criterion 7's hosted CI run on both legs, with the four files' times recorded.

## Known limitations and out of scope (read before you answer)

None of these is a CAP-151 fail. You may overrule any acceptance made under your delegation.

- **L1. QE G1 (LOW), E-QE151-1: one fault the tests no longer catch.** If a later edit made a counting child over-count consistently (mutant M9), the search would settle on about half the real n. Every assertion would still pass, so the 1536 MiB memory proof would run at about half the budget. Before CAP-151, a separate recount in the test caught this. Now the boundary values come from the same child that chose n. Only a faulty edit to this test code can cause it, never a product change. HP2 confirmed it through the real child (`n 8365` instead of `16731`). **The Orchestrator chose option (a) under your delegation:** every gate since then (gate4) compares the calibration n and bytes lines against the reference taken from gate-cap151 and FAILs on any drift. So M9 would now stop the gate. Your alternatives:
  - (b) CAP-151's own new lines gain a second plain child that recounts n and n + 1 with no search and no memo. That costs about 40 s per full run, kills M9, and needs a new E-line;
  - (c) is not recommended: it edits the owner-approved at-budget lines.

  Say "E-QE151-1 (a)" to confirm, or "(b)" to reopen the ticket for that change.
- **L2. QE G2 (INFO):** two mutants (M8, M10) are killed only by the 50-second kill timer, not by a boundary assertion. The red is slower and reads as a runner fault.
- **L3. QE G3 (INFO):** the alias-check mutant (HP4b) is killed by the child's exit status, one assertion before the pinned result, the same at base and candidate. Nothing is lost against the base.
- **L4. R-151-1 and R-151-2, retired by measurement:** the saving was estimated from logged child walls on another core. It was measured at 505 to 508 s, and even the smallest file went from 43 s to 25 s.
- **L5. The gate ran on the base tree.** Today's `main` has 33 more code and test files, none under `src/core/model/`, and one more heavy-file entry in `vitest.config.ts`. The trial merge is clean. The integration batch gate runs CAP-151 on the merged tree, and gate4's calibration diff catches any moved n.
- **L6. CAP-117 (Backlog) changes a parse-work weight.** That moves every n. Whichever lands first sets the base for the other, and the gate4 reference must then be re-based by the Orchestrator.
- **L7. Out of scope:** CAP-150 Part B (CAP-152) and the rest of CAP-150 (S3 fixture cache, S4, tiers, two cores). Also any change to `src/`, `test/helpers/`, `vitest.config.ts`, NFR-15, ADR-0001 or `PARSE_WORK_MAX`.
- **L8. The evidence logs live in a session scratch folder** (`/tmp/claude-1000/s/316987055407/scratchpad/`). If it has been cleared, U3 and U4 print errors instead of the lines above. That is not a CAP-151 fail: the same results are in notes 541aebd2 (QE) and 09f4ea02 (Orchestrator), and the gate4 reference holds the calibration lines.
- **L9. Rehearsal limits, `UNKNOWN - verify`:** U5 was not run for this pack (suite lock held), and nothing was run in zsh or on macOS.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-151 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **E-lines:** A-E1 to A-E4 are signed (49163123). **E-QE151-1:** option (a) stands unless you choose (b) (L1).
3. **Batch gate:** the integration batch's full suite runs green with N=0 on the merged tree, and gate4's calibration diff is empty (L5).
4. **Hosted CI (criterion 7):** both legs green on the pushed `main`, with the four files' times recorded. Then CAP-151 moves to Done, and both CAP-151 branches are deleted (your standing rule).

## Exit criteria

- U1 to U5 each pass, or you accept a named difference in your notes. U5 may be deferred if the suite lock stays held: say so in your notes.
- You have read L1 to L9 and the before-merge list.
- Your answer is recorded with your name, the date and your shell, and your choice on E-QE151-1.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions. On "hold", CAP-151 stays where it is, and the step you name goes back to the role that owns it.

## Rollback

- UAT: U1 to U4 only read. U3 writes to a `mktemp -d` folder and deletes it. U5 rebuilds `dist/` in the worktree (ignored by git) and releases the lock it took when it ends. On Ctrl-C its `INT` trap exits and so releases the lock too. That path was not rehearsed (`UNKNOWN - verify`). If the terminal is killed while U5 runs, or after a Ctrl-C, check `cat /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock/owner`. If it names `owner UAT-CAP-151`, remove that folder yourself. No branch, board or book is touched.
- If you hold, the candidate stays unmerged, and nothing needs reverting.
- After a merge, a rollback is a revert of the one CAP-151 commit. The four files go back to counting in the test process, and the full run is about 500 s slower again. No product code changes. If gate4's reference was re-based after CAP-151 (L6), re-base it again.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 the candidate is `d32c3710`, the worktree is clean, not root
- [ ] U2 only the four calibration files change; no helper, config or package change; four 50 s timers; no pin removed; heap-cap grep 63 to 67
- [ ] U3 n and bytes identical in all four files and in both full gates; `258835` kept; worst counting child 3028 ms
- [ ] U4 every file faster with the same test count; 505 s saved
- [ ] U5 the smallest file passes 4/4 under the suite lock, with the same n and bytes (or deferred, with the reason)
- [ ] Limitations L1 to L9 read and accepted; E-QE151-1 answered (a) or (b)
- [ ] Before-merge conditions understood: E-lines on record, batch gate with the calibration diff, hosted CI

Acceptance question:

"Olger, do you accept CAP-151 (the four calibration test files find each boundary once, in a plain child process with no coverage, saving about 505 s of every one-core full run with the same shapes, n, bytes and pinned results) at candidate d32c371081bcc54ab02cda4c50219ac98326a78f on grugops/ticket-to-pr-CAP-151? The gate passed at the candidate (9396/9396, 365 files, N=0), and A-E1 to A-E4 are signed (2026-12-14). This is on the evidence of scenarios U1 to U5, with limitations L1 to L9: QE G1 LOW (E-QE151-1, option (a) taken under your delegation), G2 and G3 INFO, and the gate on the base tree with the batch gate to follow. Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Separately, answer E-QE151-1: (a) or (b)."

| Field | Value |
|---|---|
| Answer (accept / accept with notes / hold) | |
| E-lines | A-E1..A-E4 signed 2026-12-14 (note 49163123) |
| E-QE151-1 ((a) gate diff, or (b) second recount child) | |
| Name | |
| Date | |
| Shell | |
| Notes | |

## Rehearsal record (UAT Planner, 2026-12-15)

- When and where: 2026-12-15, 07:56Z, Linux, as uid 1000, Node v26.14.0, git. No terminal was left open, and no process ran in the background.
- Rehearsed: U1 to U4 (git, logs and JSON only). The blocks were extracted from this file as written and run from `/tmp`, once in `sh` (dash) and once in bash. Both outputs were compared line by line with the expected blocks. Every line matched but one: U1 printed `suite lock held` instead of `suite lock free`, because the lock really was held then. Afterwards, `git status --porcelain` in the worktree printed `0`.
- **Not rehearsed: suite lock held:** U5 (the calibration file under the suite lock). The suite lock directory was present at every check (07:47Z, 07:50Z and 07:56Z), held by `cap154-pr3` (qe-e2e, CAP-154 PR-3) since 05:28Z. Under the brief for this task, no vitest run is made while the lock exists. So no test file was run for this pack. Its expected lines come from the candidate measurement log `m151/parse-work-calibration-cand.log` (n, bytes, 4/4). Treat them as `UNKNOWN - verify` until you run U5.
- Not run in zsh or on macOS.
- The rehearsal is not a sign-off. Only your answer is.
- The lock wrapper of U5 was checked with a stand-in lock folder in the UAT Planner scratch folder and `echo` in place of vitest. A free lock was taken, its owner file written, and the lock released on exit. A held lock gave `suite lock held, stop: …` and exit 3, and was left in place. The `INT`/`TERM` trap was added after that check and is not rehearsed.
