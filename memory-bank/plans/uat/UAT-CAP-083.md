# UAT-CAP-083: `positions diff` keeps the second reference's count problem (402 errors, not 401; R62-2), owner acceptance pack

- Ticket: CAP-083 (memory-bank/plans/tickets/CAP-083.md). 4 criteria. Size XS, P3. In UAT.
- Candidate: `bee62b887bb59c37208a246c8c58024100a43ce2` on `grugops/qe-CAP-083`. It holds the product head `78e02bd80562c4c6b4c4304d8c0d4dbacbeba89c` on `grugops/ticket-to-pr-CAP-083` (one commit: `src/core/book/versions.ts`, `src/core/positions/commands.ts` and the new `test/cli/cap083-diff-count.test.ts`). The two QE commits on top (`b63492f0`, `bee62b88`) add one test file, `test/cli/cap083-qe.test.ts` (20 cases), and nothing else. So `src/` and `docs/` at the candidate are exactly `78e02bd8`'s. Base: `f71365a0`, whose `src/`, `test/`, `docs/` and `package.json` are identical to local main `f77493e4`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-14 (task `cap083-uat`, context `cap-083`, routing note 3751712d). The pack notes carry the ref `UAT-CAP-083`.
- Rehearsal: U1 to U7 were run twice, end to end and in order, by the UAT Planner on 2026-12-14 under `sh` (dash) on Linux, Node v26.14.0, npm 11.21.3, each time on a fresh scratch book, with the blocks taken out of this file as written (only `U` and the checkout path replaced, and npm's output hidden). Between the two runs only U7's last lines changed (the `exit` now reports capdesk's exit, not `wc`'s). That included U1's `git archive`, `npm ci` and `npm run build` at the candidate. Every expected line below was seen. A separate detached worktree at the candidate (`npm ci`, build) also ran the two CAP-083 test files one at a time under `taskset -c 0`: 20 of 20 and 3 of 3 passed (see "On test evidence only"). The rehearsal is not a sign-off.
- Time for you: about 20 minutes. Setup takes 5 to 10 minutes, depending on how fast `npm ci` runs; the 6 scenarios after it take about 10, mostly reading short output.

## Goal

`capdesk positions diff <a> <b>` compares two stored position versions. Each reference is read from `positions/`. A read that meets more than 200 damaged files stops there and says so with one extra line, the "count problem":

`the directory holds <N> stored versions named with this id; reading stopped after the first 200 faults` (file `positions`).

Before this fix, when both references' reads stopped, the second count problem was thrown away as a duplicate of the first, because both name the same folder `positions`. You got 401 errors instead of 402 and were not told that `<b>`'s read had stopped too. The refusal (exit 2) and the 200 cap held, and no figure was ever used, so this was diagnostics only (R62-2, LOW, accepted by you in CAP-062).

CAP-083 keeps a count problem for **every** reference whose read stopped. Everything else stays: a damaged file named by both references is still reported once, and the "folder cannot be listed" problem of CAP-082 is still reported once.

You are judging: when both reads stop, do you now see both, in an order you can follow, and does nothing else change?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Tech Lead plan a9c95d2d: Security's first way (the count problem skips the once-per-file dedupe), 0 E-lines.
- [x] Engineer (notes c74fb176, 732fa4cf): `78e02bd8`, 3 new tests, red at base (401, 401, 201), green at the candidate; the 8 plan files 185/185 single-file; lint, typecheck, build exit 0.
- [x] Orchestrator lock-chain gate at `78e02bd8` (note 1dec65f7): 9087/9087 in 341 files, 0 skipped (N=0), coverage 98.1/94.55/99.04/98.77; lint, typecheck, build, licences, skip registry and `npm test -- --maxWorkers=1` green.
- [x] QE/E2E PASS on criteria 1 to 4 (notes ef81c6ad, d2ba93e3, 0b1eb78d), then the reverse-order cases (cap083-qe2, notes 782c60f9, 28ecb372): `test/cli/cap083-qe.test.ts`, 20 cases, 19 red at base and 20/20 at `bee62b88`. No merged test edited.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, no required fix (notes 9214c81f, 305de6cb). R62-2 closed in both orders. NFR-10 and NFR-14 (output side) PASS. S83-1 (LOW) is now closed by the QE tests at `bee62b88`; S83-2 and S83-3 are INFO and routed under your standing delegation (Orchestrator note 3751712d). You may overrule.
- [ ] Not met, and not needed for UAT: a gate run at `bee62b88` with the QE file inside it (expected 342 files, 9107 tests, N=0), the integration batch gate, and hosted CI. They come after your answer (L2).
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell, and you are not root (U7's `chmod` does not stop root). Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed: capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic. One scratch book, `~/capdesk-uat-083/book`, is built outside the repository from the example book at the candidate: its made-up instruments and the two made-up accounts `DEMO-A-0001` and `DEMO-B-0002` (`examples/book/account-a.csv`, `account-b.csv`). Loading A, then B, stores two position versions: V1 `3777859fada7f662` and V2 `52a4eebb784f74b4`.

The damaged files are typed by the steps themselves. Each is named `positions/<NNNN>-<id16>.yaml` and holds one line, `broken <n>`, so its bytes never hash to the id in its name. The two ids are made up: X = `1111222233334444` and Y = `5555666677778888`. No real account, holding or person appears.

Three helpers are set in U1:

- `bookcheck` prints any change to a recorded file (expected: none), the number of files the book does not record (`untracked:`, your hand-placed files), and the commit count. `positions diff` is a read, so the commit count never moves.
- `put <id16> <count> <first number>` writes that many damaged files.
- `runs` reads a `--json` answer and prints the number of errors and warnings, then the errors as runs: a run of damaged-file errors for one id is one line (`1-200: ...`), and each count problem gets its own line.

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- a different error count, or the runs in a different order;
- a count problem with a different number or text;
- a commit count that moves, or a line before `untracked:` in `bookcheck`;
- anything you would not want, even if it matches the list: say which line, and why.

The `--json` answers hold `"as_of"`, the day you run them; `runs` does not print it.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments, so zsh takes them too. The variables `U`, `X`, `Y` and `FX` and the helpers are set in U1 and used later, so keep the same terminal.

### U1 Setup: build the candidate, make an empty scratch book, set the helpers (entry)

```sh
U=~/capdesk-uat-083
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive bee62b887bb59c37208a246c8c58024100a43ce2 | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
X=1111222233334444
Y=5555666677778888
FX=sha256:1111222233334444bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
bookcheck() { git -C "$1" status --short --untracked-files=no; echo "untracked: $(git -C "$1" ls-files --others --exclude-standard | wc -l | tr -d ' ')"; echo "commits: $(git -C "$1" rev-list --count HEAD)"; }
put() { i=$3; n=$(($3 + $2)); while [ $i -lt $n ]; do printf 'broken %s\n' $i > "$U/book/positions/$(printf '%04d' $i)-$1.yaml"; i=$((i + 1)); done; }
runs() { node -e '
const j = JSON.parse(require("fs").readFileSync(0, "utf8"));
const k = (e) => e.code + ", " + (e.file === "positions" ? "file positions" : "files named with " + String(e.file).slice(15, 31)) + ": " + e.message;
console.log("errors: " + j.errors.length + ", warnings: " + j.warnings.length);
let s = 0;
for (let i = 1; i <= j.errors.length; i++) {
  if (i === j.errors.length || j.errors[s].file === "positions" || k(j.errors[i]) !== k(j.errors[s])) {
    console.log("  " + (s + 1 === i ? i : s + 1 + "-" + i) + ": " + k(j.errors[s]));
    s = i;
  }
}'; }
cd "$U/in" && cp "$U/src/examples/book/account-a.csv" "$U/src/examples/book/account-b.csv" .
capdesk init --book ../book
bookcheck ../book
```

Expected:

- `npm ci` and `npm run build` end without an error. `npm ci` may warn that `esbuild` has an install script that was not run; that is fine.
- `command -v capdesk` names `$U/bin/capdesk`.
- `init` prints `initialised a book in …/capdesk-uat-083/book`.
- `bookcheck`: `untracked: 0`, `commits: 1`, nothing else.

### U2 Two position versions, and a clean diff between them (setup; the "before" picture)

```sh
capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-083: example instruments" --book ../book > /dev/null 2>&1; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-083: account A" --book ../book > /dev/null; echo "exit $?"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc --approval "UAT CAP-083: account B" --book ../book > /dev/null; echo "exit $?"
ls ../book/positions
capdesk positions diff 3777859fada7f662 52a4eebb784f74b4 --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
exit 0
exit 0
exit 0
0001-3777859fada7f662.yaml
0002-52a4eebb784f74b4.yaml
positions added: account: DEMO-B-0002, instrument: BOND-EUR-CORP, quantity: 340, cost_basis: 15900.00, currency: EUR
positions added: account: DEMO-B-0002, instrument: EQ-EM-USD, quantity: 900, cost_basis: 27900.00, currency: USD
positions added: account: DEMO-B-0002, instrument: EQ-WORLD-B, quantity: 920, cost_basis: 41300.00, currency: EUR
cash added: account: DEMO-B-0002, currency: EUR, amount: 3610.80
accounts added: account: DEMO-B-0002, as_of: 2026-11-27
exit 0
untracked: 0
commits: 4
```

This is the normal two-reference diff: V1 to V2 adds account B. U3 to U6 use the same command with two made-up ids whose files are damaged.

### U3 Both reads stop: 402 errors, both count problems (criterion 1; NFR-10)

X and Y each get 201 damaged files, one more than the 200 a read will report.

```sh
put $X 201 100
put $Y 201 500
capdesk positions diff $X $Y --json --book ../book > c1.json; echo "exit $?"
runs < c1.json
bookcheck ../book
```

Expected:

```
exit 2
errors: 402, warnings: 402
  1-200: FILE_MODIFIED, files named with 1111222233334444: the stored version does not match the id in its name
  201: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
  202-401: FILE_MODIFIED, files named with 5555666677778888: the stored version does not match the id in its name
  402: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
untracked: 402
commits: 4
```

What to judge: line `402` is the fix. Before CAP-083 the answer stopped at 401, and Y's stop was not mentioned (engineer and QE measured 401 at the base; see "On test evidence only"). The 402 warnings are `OUT_OF_BAND_PENDING`, one per hand-placed file. That is the book's existing scan telling you these files are not recorded (L5), not part of this fix.

### U4 The same answer as text (criterion 1, the text form)

```sh
capdesk positions diff $X $Y --book ../book > c1.out 2> c1.err; echo "exit $?"
wc -l < c1.out
grep -n 'reading stopped' c1.err
grep -c 'does not match the id in its name' c1.err
```

Expected:

```
exit 2
0
401:capdesk: FILE_MODIFIED: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults (file: positions)
803:capdesk: FILE_MODIFIED: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults (file: positions)
400
```

Each error takes two lines on stderr (the error and its `hint:`), so line 401 is the 201st error and line 803 the 402nd: X's 200, X's count line, Y's 200, Y's count line. Nothing goes to stdout. Leading spaces in front of `wc`'s `0` are fine.

### U5 Different totals, and the upper bound (criterion 2; NFR-10)

First Y gets 4 more files (205), then X gets 49 more and Y 45 more (250 each).

```sh
put $Y 4 701
capdesk positions diff $X $Y --json --book ../book > c2.json; echo "exit $?"
runs < c2.json
put $X 49 301
put $Y 45 705
capdesk positions diff $X $Y --json --book ../book > c2b.json; echo "exit $?"
runs < c2b.json
bookcheck ../book
```

Expected:

```
exit 2
errors: 402, warnings: 406
  1-200: FILE_MODIFIED, files named with 1111222233334444: the stored version does not match the id in its name
  201: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
  202-401: FILE_MODIFIED, files named with 5555666677778888: the stored version does not match the id in its name
  402: FILE_MODIFIED, file positions: the directory holds 205 stored versions named with this id; reading stopped after the first 200 faults
exit 2
errors: 402, warnings: 500
  1-200: FILE_MODIFIED, files named with 1111222233334444: the stored version does not match the id in its name
  201: FILE_MODIFIED, file positions: the directory holds 250 stored versions named with this id; reading stopped after the first 200 faults
  202-401: FILE_MODIFIED, files named with 5555666677778888: the stored version does not match the id in its name
  402: FILE_MODIFIED, file positions: the directory holds 250 stored versions named with this id; reading stopped after the first 200 faults
untracked: 500
commits: 4
```

What to judge: each count problem tells its own total (`205`, then `250` and `250`). However many files there are, the answer never goes past 402 errors: 200 plus one count line per reference.

### U6 The same id16 twice, and a read that does not stop (criterion 3; criterion 4, "reported once"; a guard)

Start again with only X's 201 files. `FX` is a full id that starts with X's 16 hex digits, so both references search the same files.

```sh
rm "$U"/book/positions/*-$X.yaml "$U"/book/positions/*-$Y.yaml
put $X 201 100
capdesk positions diff $X $FX --json --book ../book > c3.json; echo "exit $?"
runs < c3.json
capdesk positions diff $FX $X --json --book ../book > c3r.json; echo "exit $?"
runs < c3r.json
rm "$U/book/positions/0300-$X.yaml"
put $Y 201 500
capdesk positions diff $X $Y --json --book ../book > g.json; echo "exit $?"
runs < g.json
```

Expected:

```
exit 2
errors: 202, warnings: 201
  1-200: FILE_MODIFIED, files named with 1111222233334444: the stored version does not match the id in its name
  201: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
  202: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
exit 2
errors: 202, warnings: 201
  1-200: FILE_MODIFIED, files named with 1111222233334444: the stored version does not match the id in its name
  201: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
  202: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
exit 2
errors: 401, warnings: 401
  1-200: FILE_MODIFIED, files named with 1111222233334444: the stored version does not match the id in its name
  201-400: FILE_MODIFIED, files named with 5555666677778888: the stored version does not match the id in its name
  401: FILE_MODIFIED, file positions: the directory holds 201 stored versions named with this id; reading stopped after the first 200 faults
```

What to judge:

- The first two answers (criterion 3, in both orders): the 200 damaged files are named by both references but are listed once. Both reads stopped, so there are two count lines: `<a>`'s, then `<b>`'s. At the base this gave 201.
- The third answer: X now has exactly 200 files, so X's read did not stop and gets no count line; only Y's appears, last. The fix does not invent a count problem (QE's boundary guard).

### U7 The folder cannot be listed: still one problem (criterion 4, CAP-082), then clean up

```sh
chmod 000 ../book/positions
capdesk positions diff $X $Y --json --book ../book > l.json; echo "exit $?"
runs < l.json
chmod 755 ../book/positions
rm "$U"/book/positions/*-$X.yaml "$U"/book/positions/*-$Y.yaml
capdesk positions diff 3777859fada7f662 52a4eebb784f74b4 --book ../book > after.txt; echo "exit $?"
wc -l < after.txt
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
exit 2
errors: 1, warnings: 3
  1: FILE_MODIFIED, file positions: the directory cannot be listed (EACCES)
exit 0
5
no findings (4 ledger entries, 10 ledgered paths)
exit 0
untracked: 0
commits: 4
```

What to judge: with the whole folder closed, both references fail on the same folder and you get the one CAP-082 listing problem, not two (that rule is unchanged). The 3 warnings are the book scan saying it cannot see `positions/` and the two recorded versions in it. After clean-up the diff exits 0 with the 5 lines of U2 again (`after.txt`; leading spaces in front of the `5` are fine), doctor is clean, and no commit was made at any point.

### On test evidence only (not re-run in this pack)

- **A listing problem and a count problem in one command, both orders** (the race and the reverse race). One of the four listings of `positions/` must fail and the others succeed (`<a>`'s check, `<b>`'s check, `<a>`'s read, `<b>`'s read). That cannot be set up from the command line without a test seam, so it is shown by tests only:
  - `<a>` stops at 200, then `<b>`'s listing fails (EACCES, EIO, ESTALE): 202 errors, ending with `the directory cannot be listed (<code>)`. At the base, 201: the listing refusal was hidden (QE ef81c6ad).
  - `<a>`'s listing fails, then `<b>` stops (EACCES, EIO, ESTALE, and the same-id16 form): 202 errors, the listing problem first and `<b>`'s count problem last. At the base, 201 (QE 782c60f9; Security probe 305de6cb). This closed S83-1.
- **Red at the base `f71365a0`:** the engineer's 3 tests gave 401, 401 and 201 (c74fb176); QE's file gave 19 failed, 1 passed (the boundary guard of U6, which passes at the base by design).
- **Criterion 4, test integrity:** the CAP-062 and CAP-082 test files pass unedited (positions-diff 35/35, cap062-qe 22/22, cap082-qe 28/28 incl. all 9 "good listings then %s" cases, cap082-unlisted 33/33), the count message bytes are unchanged (cap067 pins), lint, typecheck, build, `npm test` and the skip registry green in gate 1dec65f7 at `78e02bd8`.
- **`isCountProblem`:** an 8-row table in the QE file pins what counts as a count problem and what does not (the listing problem, a candidate file, the heads-file count problem).

If you want to see these tests pass yourself, this optional step runs the two CAP-083 files, one at a time on one core. The UAT Planner ran exactly these on 2026-12-14 at the candidate: 20 and 3 passed. Run it in `$U/src` after U1. Do not run the full suite here: it needs the suite lock, and the integration batch runs it.

```sh
cd "$U/src"
taskset -c 0 timeout 300 npx vitest run test/cli/cap083-qe.test.ts --coverage.enabled=false
taskset -c 0 timeout 300 npx vitest run test/cli/cap083-diff-count.test.ts --coverage.enabled=false
```

On macOS there is no `taskset`; leave it out.

## Criteria coverage

- Shown by a scenario: 1 (U3 JSON, U4 text); 2 (U5); 3 (U6, both orders); 4, a file named by both references reported once (U6) and CAP-082's listing problem once (U7); NFR-10, every stopped read reported and the output bounded at 402 (U3, U5), and the command read-only (every `bookcheck`: commits stay 4).
- On QE and Security evidence only: both listing-fault orders (L4); criterion 4's test integrity, red-first, `npm test` and the skip registry; NFR-14 output side (fixed text plus two integers). QE checked criteria 1 to 4 (0b1eb78d); Security/NFR covered ASVS L1, NFR-10 and NFR-14 (9214c81f).

## Known limitations and out of scope (read before you answer)

None is a CAP-083 fail.

- **L1. S83-2 (INFO, under your delegation): the count problem is recognised by the start of its message.** The text is built from one constant, the existing message pins hold its bytes, and the QE table pins the matcher. If some later problem reused that text it would be reported more often, never hidden.
- **L2. S83-3 and QE G-1 (INFO, `UNKNOWN - verify`): no full-suite run at `bee62b88` yet.** The gate at `78e02bd8` passed (9087/9087, N=0); with the QE file it should be 342 files and 9107 tests, N=0. Not measured: the integration batch gate covers it, after your answer. Hosted CI has not run.
- **L3. QE G-2 (INFO): coverage of the new lines was not measured on its own.** The overall figure at `78e02bd8` was 98.1% lines; the tests take both sides of every condition in `isCountProblem`.
- **L4. The two listing-fault orders are test evidence only** (see "On test evidence only"): one listing of four has to fail, which needs a test seam.
- **L5. One `OUT_OF_BAND_PENDING` warning per hand-placed file** (U3 to U6: 201 to 500 warnings). That is the existing out-of-band scan (CAP-097 and earlier), unchanged here: damaged or unrecorded files in `positions/` are flagged on every command. Not in CAP-083's scope.
- **L6. Out of scope, unchanged (CAP-062 and CAP-082, accepted):** the 200 cap, the count message text, two listings per reference, and the "directory cannot be listed" problem reported once.
- **L7. No docs change.** `docs/commands.md` already says each read check is capped at 200 problems plus one count problem (`file: positions`); the fix makes the two-reference form behave that way for both reads.
- **L8. No E-lines:** no existing test was edited, so there is nothing to sign besides your answer.
- **L9. Compliance:** no new data in the output, only fixed text, two counts and the folder name. Security found no compliance hand-off (`compliance_regime: []`).
- **L10. Not rehearsed, `UNKNOWN - verify`:** zsh (the blocks have no `#` comments and no bash-only syntax); macOS (the blocks use `chmod`, `printf`, `wc`, `grep` and `node`; leave `taskset` out of the optional step). U7 does not work as root: root can list a `chmod 000` folder, so you would see the 402 shape instead of one listing problem.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-083 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **The QE file rides with the ticket:** the batch merges `grugops/qe-CAP-083` (`bee62b88`), so `test/cli/cap083-qe.test.ts` merges with the product commit.
3. **Gate:** the full suite with coverage runs twice in the integration batch, green both times, 0 skipped, with both CAP-083 test files inside it (closes L2).
4. **Overlap:** a trial merge (`git merge-tree`) of `bee62b88` with local main `f77493e4` is clean (UAT Planner, 2026-12-14). QE found `78e02bd8` clean with CAP-060 (`d6952244`, which edits another part of `versions.ts`) and with the 7 other in-flight branches. The second of CAP-060 and CAP-083 to merge merges forward and re-checks.
5. **Hosted CI** is green on the pushed main before CAP-083 moves to Done. Then the two CAP-083 branches are deleted (your standing rule).

## Exit criteria

- U1 to U7 each pass, or you accept a named difference in your notes.
- You have read L1 to L10 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-083 stays In UAT and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-083`, outside the repository and outside any real book. To undo all of it, run `rm -rf ~/capdesk-uat-083`. If you stop between U7's `chmod 000` and `chmod 755`, run `chmod 755 ~/capdesk-uat-083/book/positions` first. No branch, ticket, board or real book is touched.
- If you hold, the candidate stays unmerged on its branches, CAP-083 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge, a rollback is a revert of the CAP-083 merge commit: `positions diff` would go back to 401 in the U3 shape. The change writes nothing to any book, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 setup built and `init` gave `commits: 1`
- [ ] U2 two versions stored; the V1 to V2 diff shows account B added (`commits: 4`)
- [ ] U3 X and Y stop at 201 each: 402 errors, X's count line at 201, Y's at 402
- [ ] U4 the text form shows the two count lines at stderr lines 401 and 803, 400 damaged-file lines
- [ ] U5 Y's count says `205`; at 250 and 250 the answer is still 402
- [ ] U6 same id16 twice, both orders: 202 errors, files once, two count lines; X at exactly 200 gets no count line
- [ ] U7 an unlistable folder is one problem; after clean-up the diff and doctor are clean, `commits: 4`
- [ ] Limitations L1 to L10 read and accepted, including S83-2 and S83-3 (INFO, under your delegation)
- [ ] Before-merge conditions understood (QE file rides along, gate twice, CAP-060 order, hosted CI)

Acceptance question:

"Olger, do you accept CAP-083 (positions diff keeps the count problem of every reference whose read stopped: 402 errors, not 401; R62-2) at candidate bee62b887bb59c37208a246c8c58024100a43ce2 on grugops/qe-CAP-083 (product head 78e02bd80562c4c6b4c4304d8c0d4dbacbeba89c on grugops/ticket-to-pr-CAP-083), on the evidence of scenarios U1 to U7 and the listing-fault orders on test evidence, with limitations L1 to L10 (S83-2 and S83-3 INFO under your delegation, no gate run at bee62b88 yet, no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-083, CAP-060: accept both - Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 47 (merged at 835f182e, before CAP-060). |
