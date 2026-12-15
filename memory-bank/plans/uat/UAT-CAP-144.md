# UAT-CAP-144: six light test calls declare a 10-second timeout (CAP-112 rule; CAP-143 folded in as E-6), owner acceptance pack

- Ticket: CAP-144 (memory-bank/plans/tickets/CAP-144.md). 6 criteria. Size XS, P2. In Review, waiting for a Ready for UAT slot (4/4 full on 2026-12-15). This pack is drafted ahead of that slot. It also covers **CAP-143** (memory-bank/plans/tickets/CAP-143.md), which the Orchestrator folded in as E-6 (0bdee4f7). CAP-143 closes when CAP-144 merges.
- Candidate: `408e8b634c77c39d252538db9624c9c9884d72f4` on `grugops/ticket-to-pr-CAP-144`, worktree `/tmp/capdesk-cap144`. It is 2 commits on base `f77493e46718a66df9733a951be3dd4f2ac70add`: `400d67c0` (E-1 to E-5) and `408e8b63` (E-6, kept separate so it can be dropped by one revert). There is no QE branch: QE added no test.
- Base and main: local `main` (`0206dfcb` on 2026-12-15) has moved since the base. Batches 47 and 48 changed 16 files under `src/`, but none of the 5 test files CAP-144 edits. A trial merge onto `main` is clean (`git merge-tree --write-tree`, exit 0, UAT Planner 2026-12-15).
- Gate: **PASSED at the candidate 408e8b63** (gate-cap144, Orchestrator note 75a9288c): 9084/9084, N=0. That run was on the base tree `f77493e4`, not on today's `main` (QE G-1, see L6).
- E-lines: **"CAP-144 E-1" to "CAP-144 E-6" are already signed by you** (chat 2026-12-14, "signing these, Olger", Orchestrator note 49163123). Your E-6 signature also accepted R-143-1. Nothing new is asked to be signed here.
- Accepting human: the owner, Olger Oeselg. No agent signs this pack.
- Written by the UAT Planner on 2026-12-15 (task `uat-prep3`). The pack note carries the refs `UAT-CAP-144`, `CAP-144` and `CAP-143`.
- Rehearsal: see "Rehearsal record" at the end. In short, U1 to U3 (git only) were rehearsed in bash, and their expected lines are copied from that run. U4 and U5 run vitest and were **not rehearsed: suite lock held**. Their expected lines come from the gate JSON and from QE's runs (cae8b7b2), not from this pack.
- Time for you: about 10 minutes.

## Goal

Every test has a time limit. A test that declares none gets vitest's default of 5 seconds. On the hosted macOS runner, five such tests reached 52 to 65% of that limit on run 49172645409. A sixth, CAP-143's, reached 58% on run 48060265482, which was cancelled. One more slow day turns `main` red with no real failure behind it.

CAP-144 gives each of the six its own limit of 10 seconds by the CAP-112 rule: twice the slowest hosted time, rounded up to the next 5000, at least 10000. Nothing a test checks changes, only how long it may take. A hang still fails, now at 10 seconds.

| E | Test (`test/…`, line) | Slowest hosted macOS | Alone, local max | T |
|---|---|---|---|---|
| E-1 | `cli/policy.test.ts:912` "show and validate without <file> on a fresh book …" | 3255 ms (49172645409) | 126 ms | 10_000 |
| E-2 | `core/compute/inputs.test.ts:41` "a damaged instruments.yaml: readSelectionId …" | 3126 ms | 164 ms | 10_000 |
| E-3 | `core/compute/inputs.test.ts:31` "a ledgered prices file on or before d …" | 2904 ms | 169 ms | 10_000 |
| E-4 | `cli/run.test.ts:41` "creates runs/0001-status/manifest.yaml …" | 2829 ms | 204 ms | 10_000 |
| E-5 | `cli/doctor.test.ts:164` "an install file whose bytes changed …" | 2631 ms (49354768609, after the cut) | 269 ms | 10_000 |
| E-6 | `core/positions/cap015-qe2.test.ts:233`, a table of 28 rows (CAP-143) | 2913 ms (48060265482, cancelled) | 146 ms | 10_000 |

The alone maxima are 5 runs per file (R1, read by QE). Two hosted runs on `main` came after the ticket's table, 49354768609 and 49391720817. QE included them, and they change no T (QE G-3). E-5 keeps a literal `10_000`. It does not use `doctor.test.ts`'s own `TIMEOUT` (30_000), which would be above the rule.

You are judging two things. Does the change touch only these six calls? Do the five files still pass?

## Entry criteria (all met on 2026-12-15 unless marked)

- [x] BA/PM DoR (batch46-ba-timeouts) and Tech Lead plan cf5ec7f3 (mid, sum 5). The fold of CAP-143 as E-6 was decided by the Orchestrator under your delegation (0bdee4f7).
- [x] Engineer: `400d67c0` and `408e8b63` (notes da71e09d, 2212dfb6). Prettier, eslint, typecheck, lint and build exit 0.
- [x] You signed E-1 to E-6 on 2026-12-14 (note 49163123).
- [x] Gate at the candidate passed (gate-cap144, 9084/9084), and the R1 alone runs were 25/25 rc 0.
- [x] QE/E2E PASS_WITH_GAPS (notes cae8b7b2, 08846048). T = 10_000 by the rule for all six. The R2 hang checks failed at 10008 to 10023 ms. The diff is the six signed timeouts only (AST check). Trial merges onto `main` and CI47 are clean. G-1 and G-2 are LOW, accepted by the Orchestrator. G-3 and G-4 are INFO. G-5 is open until your push.
- [ ] You run this as a normal user, **not as root**. The test suite refuses to run as root (CAP-095).
- [ ] You run it on Linux with Node 26.13.0 or later, git and a POSIX shell, with the worktree `/tmp/capdesk-cap144` still present. If it is gone, see "Test users and data". Write your shell down (`ps -p $$ -o comm=`).
- [ ] The suite lock is free when you reach U4 (U1 prints it). These files are light and do not need the lock. A gate holding it shares core 0, though, and that slows both.

## Test users and data

No test user is needed, because capdesk is single-user. The tests make their own synthetic books in temporary folders and delete them.

Everything runs in `/tmp/capdesk-cap144`, which already has `node_modules` and `dist/`, and nothing in it is edited. Every vitest run rebuilds `dist/` in place (the `build-dist` setup). git ignores `dist/`, so `git status` stays empty. The optional U5 works in a throwaway `git archive` copy.

If `/tmp/capdesk-cap144` is gone, recreate it with `git worktree add /tmp/capdesk-cap144 grugops/ticket-to-pr-CAP-144`, then `cd /tmp/capdesk-cap144 && npm ci`. This path is not rehearsed.

## Pass rule

A step passes when you see every listed line. These are fails:

- a commit, file, line or count different from the list;
- any `+` or `-` line in U2 other than those listed;
- `TIMEOUT` other than `30_000`;
- a test failing in U4;
- anything you would not want, even if it matches. Say which line, and why.

Line order and count padding in a `sort | uniq -c` block can differ with your locale. That is not a fail.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too.

### U1 Setup: the candidate, untouched (entry)

```sh
cd /tmp/capdesk-cap144
git rev-parse HEAD
git status --porcelain | wc -l | tr -d ' '
[ "$(id -u)" != 0 ] && echo "not root"
node -v
if [ -d /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock ]; then echo "suite lock held"; else echo "suite lock free"; fi
```

Expected:

```
408e8b634c77c39d252538db9624c9c9884d72f4
0
not root
v26.14.0
suite lock free
```

`node -v` may print another 26.x version, and that is fine.

### U2 Only the six signed calls change (criterion 3)

```sh
git log --oneline f77493e4..HEAD
git diff --stat f77493e4 HEAD | tail -1
git diff -w f77493e4 HEAD | grep -E '^[-+] ' | sort | uniq -c
git diff f77493e4 HEAD -- src scripts vitest.config.ts package.json package-lock.json .github | wc -l | tr -d ' '
sed -n 55p test/cli/doctor.test.ts
```

Expected:

```
408e8b63 test(CAP-144): E-6 cap015-qe2.test.ts:233 timeout 10_000 (owner sign-off pending)
400d67c0 test(CAP-144): E-1..E-5 timeout 10_000 on 5 light calls (owner sign-off pending)
 5 files changed, 6 insertions(+), 5 deletions(-)
      5 -  });
      1 +    10_000,
      5 +  }, 10_000);
0
const TIMEOUT = 30_000;
```

What to judge:

- Five tests had their closing `  });` turned into `  }, 10_000);`.
- The table test E-6 gained one line, `    10_000,`, as the last argument of its `it.each(...)( … )` call. Its 28 rows each get 10 seconds.
- Nothing outside `test/` changed (`0`), and doctor's own `TIMEOUT` is still 30_000.
- The commit titles still say "owner sign-off pending". They were written before you signed. The signature is on record (49163123), and the titles are not rewritten.

### U3 The six tests, by name (what you signed)

```sh
sed -n '912p;940p' test/cli/policy.test.ts
sed -n '41p;47p' test/core/compute/inputs.test.ts
sed -n '31p;39p' test/core/compute/inputs.test.ts
sed -n '41p;81p' test/cli/run.test.ts
sed -n '164p;173p' test/cli/doctor.test.ts
sed -n '233,234p;245,246p' test/core/positions/cap015-qe2.test.ts
```

Expected:

```
  it("show and validate without <file> on a fresh book are exactly POLICY_HEAD_NONE, also with a hand-copied policy.yaml", async () => {
  }, 10_000);
  it("a damaged instruments.yaml: readSelectionId succeeds while compute refuses", () => {
  }, 10_000);
  it("a ledgered prices file on or before d that is not YAML: its single error equals compute's", () => {
  }, 10_000);
  it("creates runs/0001-status/manifest.yaml equal to the golden, with 1 ledger entry carrying the run id", async () => {
  }, 10_000);
  it("an install file whose bytes changed is INSTALL_DRIFT and, no longer ignored, FILE_UNTRACKED", () => {
  }, 10_000);
  it.each(cases)(
    "refuses $name before any write; a valid store follows",
    10_000,
  );
```

What to judge: these are E-1 to E-6 in order, each with its name and its new `10_000`.

### U4 Each file still passes on its own (criteria 3 and 4)

One file per command, on one core. Each command prints two lines.

```sh
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/policy.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/core/compute/inputs.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/run.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/doctor.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/core/positions/cap015-qe2.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
git status --porcelain | wc -l | tr -d ' '
```

Expected (the counts are those in the gate-cap144 JSON; **not rehearsed: suite lock held**):

```
 Test Files  1 passed (1)
      Tests  41 passed (41)
 Test Files  1 passed (1)
      Tests  3 passed (3)
 Test Files  1 passed (1)
      Tests  26 passed (26)
 Test Files  1 passed (1)
      Tests  47 passed (47)
 Test Files  1 passed (1)
      Tests  32 passed (32)
0
```

What to judge: all 149 tests in the five files pass, with none skipped, and the worktree is still clean. `doctor.test.ts` is the slowest, about 13 s in the gate. On macOS there is no `taskset`, so leave it out.

### U5 (optional) See a timeout fire, in a throwaway copy (criterion 5)

This makes E-1 (the slowest, 3255 ms hosted) wait forever, in a copy outside the worktree. QE did this for all six (10008 to 10023 ms), so you may skip it.

```sh
H=$(mktemp -d)
git archive 408e8b63 | tar -x -C "$H"
ln -s /tmp/capdesk-cap144/node_modules "$H/node_modules"
cd "$H"
sed -i.bak '912s/async () => {$/async () => { await new Promise(() => {});/' test/cli/policy.test.ts
grep -c 'await new Promise(() => {});' test/cli/policy.test.ts
taskset -c 0 timeout -s KILL 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/policy.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'timed out|Test Files |Tests '
cd /tmp/capdesk-cap144 && rm -rf "$H" && git status --porcelain | wc -l | tr -d ' '
```

Expected (**not rehearsed: suite lock held**; from QE's run, 10011 ms):

- `1`;
- one or more lines holding `Test timed out in 10000ms`;
- ` Test Files  1 failed (1)` and `Tests  1 failed | 40 passed (41)`;
- `0` at the end: the copy is gone, and the worktree is untouched.

## Criteria coverage

- Shown by a scenario:
  - criterion 3 (only the six timeouts, a literal `10_000`, `TIMEOUT` untouched, nothing outside `test/`), in U2 and U3;
  - criterion 4's file counts, in U4: 149 tests in five files, 0 skipped;
  - criterion 5, in the optional U5 (E-1).
- On evidence only:
  - criterion 1, the alone times (R1, 25 runs at the candidate, QE G-2);
  - criterion 2, T by the rule, recomputed by QE with the two later hosted runs (cae8b7b2);
  - criterion 4's full gate (gate-cap144, 9084/9084, N=0, on base `f77493e4`);
  - criterion 5 on all six E-lines (QE R2).
- Open until you push: criterion 6, the first hosted run on `main` with this change (QE G-5).

## Known limitations and out of scope (read before you answer)

None of these is a CAP-144 fail. You may overrule any acceptance made under your delegation.

- **L1. R-144-1 (MEDIUM): the band below the threshold.** On run 49172645409, four other light calls with no timeout reached 40 to 50% of the default. They are out of scope. One of them, `cli/run.test.ts:399`, has since crossed 50% and is CAP-158's E-1. Criterion 6 catches any other that crosses, through a new ticket.
- **L2. R-144-2 (MEDIUM): repeat tickets.** This is the seventh ticket by this rule. Your Q3 (6716f64b) keeps one ticket per run. A rule that new light tests declare a timeout at merge is an open question for the Architect, not this ticket.
- **L3. R-144-3 (LOW): a slow leg.** All five of E-1 to E-5 come from one macOS leg that was slow as a whole (2952 s). If you rule that a leg this slow does not count, CAP-144 goes back to Backlog.
- **L4. R-144-4 (LOW): a later hosted run.** QE read the two runs after the cut (49354768609, 49391720817), and no T moves. A run after them: `UNKNOWN - verify` at merge (`gh run list --branch main`).
- **L5. R-143-1 (LOW), accepted with your E-6 signature:** E-6's two rows at 2500 ms or more come from a cancelled run. On the other 17 macOS legs its highest is 2491 ms.
- **L6. QE G-1 (LOW, accepted by the Orchestrator):** the gate passed on base `f77493e4`. Today's `main` has batch 47 and 48 changes under `src/`, and no gate-form run exists on the merged tree. On QE's trial merge the five files pass 149/149, single-file. The integration batch's T2 run covers this.
- **L7. QE G-2 (LOW, accepted by the Orchestrator):** the R1 alone runs were taken at the candidate, not at the base as criterion 1 says. It is equivalent, because the bodies are byte-identical and a timeout cannot change a duration.
- **L8. QE G-3 (INFO):** E-5's hosted macOS max is now 2631 ms, above the table's 2604. T is unchanged. It is recorded at criterion 6.
- **L9. QE G-4 (INFO): synchronous hangs.** The bodies of E-2, E-3, E-5 and E-6 are synchronous. A hang that blocks the event loop is caught by no vitest timeout. That was true before CAP-144, which does not change it.
- **L10. QE G-5 (OPEN):** criterion 6 needs your push. It stays `UNKNOWN - verify` until the first hosted run on `main` with this change.
- **L11. Out of scope:** `describe`, global and config timeouts; `doctor.test.ts`'s `TIMEOUT`; retry and skip; making any test cheaper; the R-144-1 band; the CAP-112 survey tool.
- **L12. Rehearsal limits, `UNKNOWN - verify`:** U4 and U5 were not run for this pack (suite lock held), and nothing was run in zsh or on macOS.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-144 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **E-lines:** "CAP-144 E-1" to "CAP-144 E-6" are signed (49163123). If you now withdraw one, the CAP-112 Split rule drops it. E-6 is its own commit for that reason.
3. **Merge order:** CAP-158 also edits `test/cli/run.test.ts`, at line 414 and not line 81. The two merge in either order, and the trial merge is clean (QE ffdaf3cd).
4. **Batch gate (G-1):** the integration batch's full suite runs green with N=0 on the merged tree.
5. **Hosted CI (criterion 6):** each of the six passes on both legs with 0 timeouts, and the macOS times are recorded. Then CAP-144 moves to Done, CAP-143 closes with it, and the branch is deleted (your standing rule).

## Exit criteria

- U1 to U4 each pass, or you accept a named difference in your notes. U5 is optional.
- You have read L1 to L12 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions. On "hold", CAP-144 stays where it is, and the step you name goes back to the role that owns it.

## Rollback

- UAT: U1 to U4 only read the worktree. vitest rebuilds `dist/`, which git ignores. U5 works in a `mktemp -d` copy and deletes it. If you stop U5 half-way, run its last line from the same terminal. No branch, board or real book is touched.
- If you hold, the candidate stays unmerged on its branch, and nothing needs reverting.
- After a merge, a rollback is a revert of the merge, or of `408e8b63` alone for E-6. The tests then go back to the 5-second default. No product code or stored format changes.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 the candidate is `408e8b63`, the worktree is clean, not root
- [ ] U2 two commits; five closes become `  }, 10_000);` and E-6 gains `    10_000,`; nothing outside `test/`; `TIMEOUT = 30_000` stays
- [ ] U3 the six named tests are E-1 to E-6
- [ ] U4 the five files pass alone: 41, 3, 26, 47 and 32 tests; the worktree is still clean
- [ ] U5 (optional) E-1, made to hang, fails at 10 seconds
- [ ] Limitations L1 to L12 read and accepted, including R-144-1 and R-144-2 (MEDIUM) and QE G-1 and G-2 (LOW, under your delegation)
- [ ] Before-merge conditions understood: E-lines on record, either merge order with CAP-158, batch gate on the merged tree, hosted CI; CAP-143 closes with CAP-144

Acceptance question:

"Olger, do you accept CAP-144, with CAP-143 folded in as E-6 (six light tests that reached 52 to 65% of the 5-second default on hosted macOS now declare a timeout of 10_000 by the CAP-112 rule, with nothing else changed), at candidate 408e8b634c77c39d252538db9624c9c9884d72f4 on grugops/ticket-to-pr-CAP-144? The gate passed at the candidate on base f77493e4 (9084/9084, N=0), and E-1 to E-6 are signed (2026-12-14). This is on the evidence of scenarios U1 to U4 (U5 optional), with limitations L1 to L12: R-144-1 and R-144-2 MEDIUM, R-144-3, R-144-4 and R-143-1 LOW, QE G-1 and G-2 LOW under your delegation, G-3 and G-4 INFO, and G-5 open until your push. Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer (accept / accept with notes / hold) | |
| E-lines | signed 2026-12-14 (note 49163123); withdraw any here: |
| Name | |
| Date | |
| Shell | |
| Notes | |

## Rehearsal record (UAT Planner, 2026-12-15)

- When and where: 2026-12-15, 07:56Z, Linux, as uid 1000, Node v26.14.0, git. No terminal was left open, and no process ran in the background.
- Rehearsed: U1 to U3 (git only). The blocks were extracted from this file as written and run from `/tmp`, once in `sh` (dash) and once in bash. Both outputs were compared line by line with the expected blocks. Every line matched but one: U1 printed `suite lock held` instead of `suite lock free`, because the lock really was held then. Afterwards, `git status --porcelain` in the worktree printed `0`.
- **Not rehearsed: suite lock held:** U4 (the five files) and U5 (the optional hang check). The suite lock directory was present at every check (07:47Z, 07:50Z and 07:56Z), held by `cap154-pr3` (qe-e2e, CAP-154 PR-3) since 05:28Z. Under the brief for this task, no vitest run is made while the lock exists. So no test file was run for this pack. Their expected lines come from the gate-cap144 JSON (per-file counts) and from QE (cae8b7b2, the hang checks). Treat them as `UNKNOWN - verify` until you run them.
- Not run in zsh or on macOS.
- The rehearsal is not a sign-off. Only your answer is.
