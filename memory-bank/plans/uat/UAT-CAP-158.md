# UAT-CAP-158: six more light test calls declare a 10-second timeout (CAP-112 rule, ci47 survey), owner acceptance pack

- Ticket: CAP-158 (memory-bank/plans/tickets/CAP-158.md). 6 criteria. Size XS, P2. In Review, waiting for a Ready for UAT slot (4/4 full on 2026-12-15). This pack is drafted ahead of that slot.
- Candidate: `5335f2b4bacba3b21aa2f1bf9c4ec2ceded56667` on `grugops/ticket-to-pr-CAP-158`, worktree `/tmp/capdesk-cap158`. It is 6 commits on base `2b6378dab3680223bd90e82db41fa1ab57de6622`, one per E-line, in E order: `bd60165b` E-1, `7f094e29` E-2, `29937fa8` E-3, `df0e9fda` E-4, `d0e02f51` E-5, `5335f2b4` E-6. Each commit changes one line in one test file. There is no QE branch: QE added no test.
- Base and main: the base's code (`src`, `test`, `scripts`, `vitest.config.ts`, `package*.json`, `.github`) is identical to local `main` `0206dfcb` (UAT Planner, 2026-12-15). A trial merge onto `main` and onto CAP-144's `408e8b63` is clean (`git merge-tree --write-tree`, exit 0).
- Gate: **PASSED at the candidate 5335f2b4** (gate-cap158, Orchestrator note 594d6c65): T2 single run, 9530/9530 tests in 378 files, N=0 skipped, coverage 98.25/94.74/99.27/98.8. The calibration lines match the reference.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack or its E-lines. No agent signs it.
- Written by the UAT Planner on 2026-12-15 (task `uat-prep3`). The pack note carries the refs `UAT-CAP-158` and `CAP-158`.
- Rehearsal: see "Rehearsal record" at the end. In short, U1 to U3 (git only) were rehearsed in bash, and their expected lines are copied from that run. U4 and U5 run vitest and were **not rehearsed: suite lock held**. Their expected lines come from the gate JSON and from QE's runs (ffdaf3cd), not from this pack.
- Time for you: about 10 minutes. Each vitest run first rebuilds `dist/` with `tsc`, which takes some seconds, then runs one file in a few seconds.

## Goal

Every test has a time limit. A test that declares none gets vitest's default of 5 seconds. On the hosted macOS runner, six such tests took 2.5 to 3.2 seconds, 50 to 64% of that limit, on runs 49354768609 and 49391720817. One more slow day turns `main` red with no real failure behind it. Then no ticket can close on that run.

CAP-158 gives each of the six its own limit of 10 seconds, by the CAP-112 rule: twice the slowest hosted time (at most 3220 ms, so 6440 ms), rounded up to the next 5000, at least 10000. Nothing a test checks changes, only how long it may take. A test that hangs still fails, now at 10 seconds.

| E | Test (`test/…`, line) | Slowest hosted macOS | Alone, local max | T |
|---|---|---|---|---|
| E-1 | `cli/run.test.ts:399` "equals compute --json data.inputs.prices, …" | 3176 ms (run 2) | 238 ms | 10_000 |
| E-2 | `cli/out-of-band-write.test.ts:356` "a pending INSTALL_DRIFT and a pending UNCOMMITTED: …" | 2856 ms (run 2) | 93 ms | 10_000 |
| E-3 | `core/book/cap060-gap2.test.ts:123` "criterion 1: the recovering write and the next 3 …" | 3220 ms (run 1) | 259 ms | 10_000 |
| E-4 | `cli/compute.test.ts:793` "is not refused and adds no warning; …" | 2687 ms (run 2) | 135 ms | 10_000 |
| E-5 | `cli/cap008-doctor-qe2.test.ts:423` "an annotated tag as a detached HEAD is a commit; …" | 2555 ms (run 2) | 171 ms | 10_000 |
| E-6 | `cli/run-faults.test.ts:96` "instruments.yaml damaged: run start exits 0 …" | 2506 ms (run 1) | 248 ms | 10_000 |

Run 1 is 49354768609 (main `aadbce40`), and run 2 is 49391720817 (main `4df0d28f`). The alone maxima are 5 runs per file at the base (Orchestrator 594d6c65). A test reaches 15_000 only if its alone time passes 2500 ms or a hosted time passes 5000 ms. None is near that.

You are judging three things. Does the change touch only these six closing lines? Do the six files still pass? Do you sign each of the six edits to a merged test, as ADR-0001 gf-arch72 requires?

## Entry criteria (all met on 2026-12-15 unless marked)

- [x] BA/PM DoR (bapm-ci47-follow) and Tech Lead plan 337497c3 (mid, sum 6). Under your delegation, the Orchestrator accepted R-158-5 to R-158-7 as LOW. Build `b48r1` stands in for the local runs under load.
- [x] Engineer `5335f2b4` (notes d4ec2d41, dd7078f5): prettier, lint, typecheck and build exit 0. The six files pass 143/143.
- [x] Lock runs (Orchestrator 594d6c65): 30 alone runs at base `2b6378da`, and the E-3 hang check timed out at 10019 ms.
- [x] Gate at the candidate passed (above).
- [x] QE/E2E PASS_WITH_GAPS (notes ffdaf3cd, bbc7f6ed). T = 10_000 by the rule for all six. Hang checks on E-1, E-2, E-4, E-5 and E-6 failed at 10003 to 10030 ms. The diff is the six closes only (AST check), and the trial merges are clean. G-1 to G-3 are INFO, and G-4 is open until your push.
- [ ] **Your signatures on "CAP-158 E-1" to "CAP-158 E-6". None is signed yet.** They are a merge item, not an entry item (see "Before merge").
- [ ] You run this as a normal user, **not as root**. The test suite refuses to run as root (CAP-095).
- [ ] You run it on Linux with Node 26.13.0 or later, git and a POSIX shell, with the worktree `/tmp/capdesk-cap158` still present. If it is gone, see "Test users and data". Write your shell down in the sign-off (`ps -p $$ -o comm=`).
- [ ] The suite lock is free when you reach U4 (U1 prints it). The files here are light, so they do not need the lock. A full gate holding it runs on the same core 0, though, and that makes both slower.

## Test users and data

No test user is needed, because capdesk is single-user. The tests make their own synthetic books in temporary folders and delete them. No real book is read.

Everything runs in the ticket's worktree `/tmp/capdesk-cap158`, which already has `node_modules` and `dist/`, and nothing in it is edited. One thing to know is that every vitest run rebuilds `dist/` in place (the `build-dist` setup). `dist/` is ignored by git, so `git status` stays empty. The optional U5 works in a throwaway copy made with `git archive`, never in the worktree.

If `/tmp/capdesk-cap158` is gone, recreate it with `git worktree add /tmp/capdesk-cap158 grugops/ticket-to-pr-CAP-158`, then `cd /tmp/capdesk-cap158 && npm ci`. This path is not rehearsed, and it adds a few minutes.

## Pass rule

A step passes when you see every listed line. These are fails:

- a commit, file, line or count different from the list;
- any `+` or `-` line in U2 other than the closes listed;
- a test failing in U4;
- anything you would not want, even if it matches. Say which line, and why.

Line order inside a `sort | uniq -c` block can differ with your locale, and the padding before the counts can differ too. Neither is a fail.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too.

### U1 Setup: the candidate, untouched (entry)

```sh
cd /tmp/capdesk-cap158
git rev-parse HEAD
git status --porcelain | wc -l | tr -d ' '
[ "$(id -u)" != 0 ] && echo "not root"
node -v
if [ -d /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock ]; then echo "suite lock held"; else echo "suite lock free"; fi
```

Expected:

```
5335f2b4bacba3b21aa2f1bf9c4ec2ceded56667
0
not root
v26.14.0
suite lock free
```

`node -v` may print another 26.x version, and that is fine. If it prints `suite lock held`, you may still go on, but U4 will be slower. Waiting until it is free is better.

### U2 Only the six closing lines change (criterion 3)

```sh
git log --oneline 2b6378da..HEAD
git diff --stat 2b6378da HEAD | tail -1
git diff -w 2b6378da HEAD | grep -E '^[-+] ' | sort | uniq -c
git diff 2b6378da HEAD -- src scripts vitest.config.ts package.json package-lock.json .github | wc -l | tr -d ' '
```

Expected:

```
5335f2b4 test(CAP-158): E-6 test/cli/run-faults.test.ts:96 timeout 10_000 (owner sign-off pending)
d0e02f51 test(CAP-158): E-5 test/cli/cap008-doctor-qe2.test.ts:423 timeout 10_000 (owner sign-off pending)
df0e9fda test(CAP-158): E-4 test/cli/compute.test.ts:793 timeout 10_000 (owner sign-off pending)
29937fa8 test(CAP-158): E-3 test/core/book/cap060-gap2.test.ts:123 timeout 10_000 (owner sign-off pending)
7f094e29 test(CAP-158): E-2 test/cli/out-of-band-write.test.ts:356 timeout 10_000 (owner sign-off pending)
bd60165b test(CAP-158): E-1 test/cli/run.test.ts:399 timeout 10_000 (owner sign-off pending)
 6 files changed, 6 insertions(+), 6 deletions(-)
      6 -  });
      6 +  }, 10_000);
0
```

What to judge:

- There are six commits, one per E-line, so any line you do not sign can be dropped alone (the CAP-112 Split rule).
- Each change turns a test's closing `  });` into `  }, 10_000);`. Nothing else is added or removed.
- `0` means no product code, script, config, package or CI file changed.

### U3 The six tests, by name (criterion 3; what you sign)

Each pair below is one test's first line, with its name, and its last line, now carrying `10_000`.

```sh
sed -n '399p;414p' test/cli/run.test.ts
sed -n '356p;371p' test/cli/out-of-band-write.test.ts
sed -n '123p;143p' test/core/book/cap060-gap2.test.ts
sed -n '793p;816p' test/cli/compute.test.ts
sed -n '423p;447p' test/cli/cap008-doctor-qe2.test.ts
sed -n '96p;105p' test/cli/run-faults.test.ts
```

Expected:

```
  it("equals compute --json data.inputs.prices, and a later close leaves it unchanged", async () => {
  }, 10_000);
  it("a pending INSTALL_DRIFT and a pending UNCOMMITTED: the write exits 0 with neither code anywhere", async () => {
  }, 10_000);
  it("criterion 1: the recovering write and the next 3 each commit once; doctor lists 0 UNCOMMITTED", async () => {
  }, 10_000);
  it("is not refused and adds no warning; closes show their age at that as-of", async () => {
  }, 10_000);
  it("an annotated tag as a detached HEAD is a commit; a valid detached HEAD gives 0 findings", () => {
  }, 10_000);
  it("instruments.yaml damaged: run start exits 0 with the id recorded before, compute exits 2", async () => {
  }, 10_000);
```

What to judge: these are E-1 to E-6 in order, the six tests you are asked to sign. The test names and the lines between them are unchanged (U2).

### U4 Each file still passes on its own (criteria 3 and 4)

One file per command, on one core, as AGENTS.md asks. Each command prints two lines.

```sh
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/run.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/out-of-band-write.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/core/book/cap060-gap2.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/compute.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/cap008-doctor-qe2.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/run-faults.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
git status --porcelain | wc -l | tr -d ' '
```

Expected (the counts are those in the gate-cap158 JSON; **not rehearsed: suite lock held**):

```
 Test Files  1 passed (1)
      Tests  26 passed (26)
 Test Files  1 passed (1)
      Tests  37 passed (37)
 Test Files  1 passed (1)
      Tests  6 passed (6)
 Test Files  1 passed (1)
      Tests  41 passed (41)
 Test Files  1 passed (1)
      Tests  16 passed (16)
 Test Files  1 passed (1)
      Tests  17 passed (17)
0
```

What to judge: all 143 tests in the six files pass, with none skipped, and the worktree is still clean. On macOS there is no `taskset`, so leave it out.

### U5 (optional) See a timeout fire, in a throwaway copy (criterion 5)

This makes E-3 (the slowest, 3220 ms hosted) wait forever, in a copy outside the worktree, and shows that vitest stops it at 10 seconds. QE did this for all six (10003 to 10030 ms), so you may skip it.

```sh
H=$(mktemp -d)
git archive 5335f2b4 | tar -x -C "$H"
ln -s /tmp/capdesk-cap158/node_modules "$H/node_modules"
cd "$H"
sed -i.bak '123s/async () => {$/async () => { await new Promise(() => {});/' test/core/book/cap060-gap2.test.ts
grep -c 'await new Promise(() => {});' test/core/book/cap060-gap2.test.ts
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/core/book/cap060-gap2.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'timed out|Test Files |Tests '
cd /tmp/capdesk-cap158 && rm -rf "$H" && git status --porcelain | wc -l | tr -d ' '
```

Expected (**not rehearsed: suite lock held**; from QE's and the Orchestrator's runs):

- `1` (the hang was put in once);
- one or more lines holding `Test timed out in 10000ms`;
- ` Test Files  1 failed (1)` and `Tests  1 failed | 5 passed (6)`;
- `0` at the end: the copy is gone, and the worktree is untouched.

## Criteria coverage

- Shown by a scenario:
  - criterion 3 (only timeouts change, a literal `10_000`, nothing outside `test/`), in U2 and U3;
  - criterion 4's file counts, in U4: 143 tests in the six files, 0 skipped;
  - criterion 5, in the optional U5 (one E-line).
- On evidence only:
  - criterion 1, the alone times: 30 runs at base `2b6378da`, maxima 93 to 259 ms (Orchestrator 594d6c65);
  - criterion 2, T by the rule: QE recomputed it from the raw JSONs and the two hosted logs (ffdaf3cd). The hosted term decides on all six (5012 to 6440 ms, giving 10000);
  - criterion 4's full gate (9530/9530, 378 files, N=0) and the skip registry (gate-cap158). `npm test` is read as CI's unit step at criterion 6 (R-158-5);
  - criterion 5 on all six E-lines: E-3 at 10019 ms, and E-1, E-2, E-4, E-5, E-6 at 10003 to 10030 ms (QE ffdaf3cd).
- Open until you push: criterion 6, the first hosted run on `main` with this change (QE G-4).

## Known limitations and out of scope (read before you answer)

None of these is a CAP-158 fail. You may overrule any acceptance made under your delegation.

- **L1. R-158-1 (LOW): slow and red legs.** Both source legs were the slowest macOS legs on record (2800.61 s and 3125.50 s). Both runs were red on macOS for the cap133 and cap128 cause that CI47 fixes. Your process (6716f64b) surveys green runs. The threshold counts any hosted macOS leg, though, and CAP-143 came from a cancelled run. **If you rule that a red or this slow leg does not count, say so: CAP-158 goes back to Backlog, and the calls are re-checked on the first green run with CI47.**
- **L2. R-158-2 (LOW): the survey's parse count MISMATCH.** Until CAP-159 (FU-158-1) lands, every per-run survey exits 1 on the multi-line title of `cap086-qe.test.ts:223`. That call declares `30_000`. QE re-parsed both runs with CAP-159's fixed parser and found the same rows, so none of the six hides behind the mismatch. Criterion 6's third bullet holds the check until then.
- **L3. R-158-3 (MEDIUM): repeat tickets.** This is the ninth ticket by this rule, plus CI47 E-3 to E-9. Your Q3 (6716f64b) keeps one ticket per run, so no new approach is proposed. You may revisit Q3 at any time. A rule that new light tests declare a timeout at merge is still an open question for the Architect.
- **L4. R-158-4 (LOW): a later hosted run.** QE saw no hosted run on `main` after 49391720817 at 01:16Z. A later run that put one of the six over 5000 ms would raise its T to 15000. `UNKNOWN - verify` at merge: `gh run list --branch main`.
- **L5. R-158-5 to R-158-7 (LOW, accepted by the Orchestrator under your delegation):**
  - R-158-5: criterion 4's local `npm test` is read as CI's unit step, per AGENTS.md (CAP-149, e1f2f5a1);
  - R-158-6: lock-queue delay;
  - R-158-7: the base moves if a batch or CAP-144 merges first. The counts move with it, and E-1's line does not.
- **L6. QE G-1 (INFO): a synchronous hang.** E-5's body is synchronous. A hang that blocks the event loop is caught by no vitest timeout, so QE's hang check made it `async`. That was true before CAP-158, which does not change it. It is the same as CAP-144 G-4.
- **L7. QE G-2 (INFO):** local Node is v26.14.0 and hosted is v26.15.0. The hosted term decides T on all six, so this does not matter here.
- **L8. QE G-3 (INFO):** run 2's Ubuntu times are now known: 650, 533, 676, 418, 364 and 709 ms. They are recorded at criterion 6.
- **L9. QE G-4 (OPEN):** criterion 6 needs your push. It stays `UNKNOWN - verify` until the first hosted run on `main` with this change. If CAP-159 has merged by then, the parse count must be clean.
- **L10. Out of scope:** the survey tool fix (CAP-159); `describe`, global and config timeouts; retry and skip; making any test cheaper; any light test under 2500 ms on every hosted macOS leg; the calls of CAP-131 to CAP-144 and CI47.
- **L11. Rehearsal limits, `UNKNOWN - verify`:** U4 and U5 were not run for this pack (suite lock held), and nothing was run in zsh or on macOS. Their expected lines come from the gate and from QE.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-158 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **The E-lines are signed:** you write "CAP-158 E-1" to "CAP-158 E-6" **on a separate line**, apart from your answer. "CAP-158 E-1..E-6" is enough for all six. Each line you leave out is dropped with its own commit (CAP-112 Split rule). That test keeps the default, and BA/PM records it as a known macOS flake. Without any signature, CAP-158 does not merge, even if you accept.
3. **Merge order:** CAP-144 also edits `test/cli/run.test.ts`, at line 81 and not line 414. The two merge in either order. QE and the UAT Planner found the trial merge clean.
4. **Batch gate:** the integration batch's full suite runs green with N=0. If a batch or CAP-144 merges first, the counts move with it (R-158-7).
5. **Hosted CI (criterion 6):** each of the six passes on both legs with 0 timeouts, and the macOS times are recorded on the ticket. Then CAP-158 moves to Done, and its branch is deleted (your standing rule).

## Exit criteria

- U1 to U4 each pass, or you accept a named difference in your notes. U5 is optional.
- You have read L1 to L11 and the before-merge list.
- Your answer is recorded with your name, the date and your shell. Each of "CAP-158 E-1" to "CAP-158 E-6" is signed on its own line or explicitly withheld.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions. On "hold", CAP-158 stays where it is, and the step you name goes back to the role that owns it.

## Rollback

- UAT: U1 to U4 only read the worktree. vitest rebuilds `dist/`, which git ignores. U5 works in a `mktemp -d` copy and deletes it. If you stop U5 half-way, run its last line from the same terminal. No branch, board or real book is touched.
- If you hold, the candidate stays unmerged on its branch, and nothing needs reverting.
- After a merge, a rollback is a revert of one E-line's commit or of the whole merge. The test then goes back to the 5-second default. No product code or stored format changes.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 the candidate is `5335f2b4`, the worktree is clean, not root
- [ ] U2 six commits, one per E-line; the only change is six closes `  });` to `  }, 10_000);`; nothing outside `test/`
- [ ] U3 the six named tests are E-1 to E-6
- [ ] U4 the six files pass alone: 26, 37, 6, 41, 16 and 17 tests; the worktree is still clean
- [ ] U5 (optional) E-3, made to hang, fails at 10 seconds
- [ ] Limitations L1 to L11 read and accepted, including R-158-1 (your ruling on slow or red legs) and R-158-3 (MEDIUM, Q3)
- [ ] Before-merge conditions understood: each E-line signed on its own line, either merge order with CAP-144, batch gate, hosted CI

Acceptance question:

"Olger, do you accept CAP-158 (six light tests that reached 50 to 64% of the 5-second default on hosted macOS now declare a timeout of 10_000 by the CAP-112 rule, with nothing else changed) at candidate 5335f2b4bacba3b21aa2f1bf9c4ec2ceded56667 on grugops/ticket-to-pr-CAP-158? The gate passed at the candidate (9530/9530, 378 files, N=0). This is on the evidence of scenarios U1 to U4 (U5 optional), with limitations L1 to L11: R-158-1 LOW (your ruling on slow or red legs), R-158-2 LOW, R-158-3 MEDIUM, R-158-4 to R-158-7 LOW, QE G-1 to G-3 INFO, and G-4 open until your push. Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell. Separately, on its own line, sign "CAP-158 E-1" to "CAP-158 E-6" for the six test edits, or name the lines you withhold."

| Field | Value |
|---|---|
| Answer (accept / accept with notes / hold) | |
| E-lines (CAP-158 E-1..E-6: signed / withheld, per line) | |
| R-158-1 ruling (slow or red legs count: yes / no) | |
| Name | |
| Date | |
| Shell | |
| Notes | |

## Rehearsal record (UAT Planner, 2026-12-15)

- When and where: 2026-12-15, 07:56Z, Linux, as uid 1000, Node v26.14.0, git. No terminal was left open, and no process ran in the background.
- Rehearsed: U1 to U3 (git only). The blocks were extracted from this file as written and run from `/tmp`, once in `sh` (dash) and once in bash. Both outputs were compared line by line with the expected blocks. Every line matched but one: U1 printed `suite lock held` instead of `suite lock free`, because the lock really was held then. Afterwards, `git status --porcelain` in the worktree printed `0`.
- **Not rehearsed: suite lock held:** U4 (the six files) and U5 (the optional hang check). The suite lock directory was present at every check (07:47Z, 07:50Z and 07:56Z), held by `cap154-pr3` (qe-e2e, CAP-154 PR-3) since 05:28Z. Under the brief for this task, no vitest run is made while the lock exists. So no test file was run for this pack. Their expected lines come from the gate-cap158 JSON (per-file counts) and from QE (ffdaf3cd, the hang checks). Treat them as `UNKNOWN - verify` until you run them.
- Not run in zsh or on macOS.
- The rehearsal is not a sign-off. Only your answer is.
