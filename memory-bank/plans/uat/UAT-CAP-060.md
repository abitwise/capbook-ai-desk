# UAT-CAP-060: Writer and init recovery hardening, owner acceptance pack

- Ticket: CAP-060 (memory-bank/plans/tickets/CAP-060.md). 10 criteria. Size M, P2. In UAT.
- Candidate: `c9031a027bd60bd7e4d406ce3af12ce57631060d` on `grugops/qe-CAP-060`. It holds the product head `d69522444fb963ba6fb2c4f80c88b348a715bf35` on `grugops/ticket-to-pr-CAP-060`. That is one commit, which changes `src/core/book/git.ts`, `doctor.ts`, `writer.ts` and `versions.ts` and adds 5 test files with 23 tests. The QE commit on top adds 2 test files with 11 tests and nothing else, so `src/` and `docs/` at the candidate are exactly `d6952244`'s. Base: `f71365a0`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-14 (task `cap060-uat`, context `cap-060`, routing note d9133251). The pack notes carry the ref `UAT-CAP-060`.
- Rehearsal: the UAT Planner ran U1 to U7 twice on 2026-12-14, end to end and in order, under `sh` (dash) on Linux with Node v26.14.0, npm 11.21.3 and git 2.53.0. Each run used a fresh scratch folder outside the repository, and each included U1's `git archive`, `npm ci` and `npm run build` at the candidate. The second run took the blocks out of this file as written; only `U` and the checkout path were replaced, and npm's output was hidden. Every expected line below was seen. A separate detached worktree at the candidate (`npm ci`, build) ran the 7 CAP-060 test files one at a time under `taskset -c 0`: 34 of 34 passed (see "On test evidence only"). The optional step's block, taken from this file, gave 34 of 34 again in the second run's build. The "before" lines quoted in U2, U5, U6 and U7 were measured on the same day with a build of the base `f71365a0`. The rehearsal is not a sign-off.
- Time for you: about 25 minutes. Setup takes 5 to 10 minutes, depending on how fast `npm ci` runs. The 6 scenarios after it take about 15 minutes, mostly reading short output.

## Goal

CAP-060 makes four recovery paths safe. Each one is a case where a fault used to leave your book in a state that no capdesk command could get out of:

1. **init on a broken git repository (Gap 3).** If `.git/HEAD` is garbage, `capdesk init` used to make every book file and then fail at the first commit. That left a half-made book, and a second `init` said `BOOK_EXISTS`. Now init checks git first. If git is not usable, it exits 1 with `GIT_FAILED` and makes no book file. You repair git, and init then works or refuses as it always has.
2. **A version write that fails (N2).** A store writes the new version file and also the pointer files that name it: `.capdesk/state.yaml`, and `policy.yaml` for a policy. Before, the pointers were written first. A fault on the version (a full disk, a permission problem, a crash) therefore left a pointer naming a version that did not exist, and every later command refused. Now the version file is written first. A fault leaves the pointers and the ledger exactly as they were. You fix the fault and run the same command again.
3. **A delete that failed to commit, then a write under the same name (Gap 2).** A file `d` is deleted, but git's commit fails. You then write `d/x`. Before, every later commit jammed, and git staged any file of yours that sat under `d/`. Now the next write commits both the delete and `d/x`, and only files capdesk recorded are staged. M0 has no command that deletes, so you cannot trigger this from the command line. It is shown on test evidence.
4. **A version number too long for a file name (N3).** A stored file with a huge number used to make every store crash with an internal error. Now numbers are capped at 32 digits, and a store refuses with `FILE_MODIFIED`, naming the file. This needs a ledgered, committed file with a 33-digit number, which no command can make. It is shown on test evidence.

Nothing new is added: no command, no code, no message, no stored format. Ledger lines are byte for byte what the base writes.

You are judging this: when one of these faults hits, does capdesk leave your book as it was, and tell you enough to fix it and carry on?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Architect ruling D-060-1 (ADR-0004 (cap-060-arch), note b360acd6), and the BA/PM Definition of Ready (note cf761954).
- [x] Tech Lead plan f9cfdbed: senior, D = 32 digits, 0 E-lines.
- [x] Engineer: `d6952244` (notes bc853225, df7df616). It has 23 new tests, each red at base and green at the candidate. Lint, typecheck and build exit 0.
- [x] Orchestrator lock-chain gate at `d6952244` (note 353ccc61): 9107/9107 in 345 files, 0 skipped (N=0), coverage 98.08/94.54/99.05/98.78. Lint, typecheck, build, licences, the skip registry and `npm test -- --maxWorkers=1` were green.
- [x] QE/E2E PASS on criteria 1 to 10 (notes ec146d33, 75a6b486, 61ff2315). QE added 11 tests at `c9031a02` (9 red at base), ran 20 mutants (17 killed) and found merge-tree clean against CAP-083, CAP-145 and batch 47. No merged test was edited.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, with no required fix (notes a836d32a, c0b5e99a). The Orchestrator accepted R1 to R3 as LOW under your delegation (note d9133251). You may overrule.
- [x] BA/PM (note a4725694): G1/R1 became follow-up CAP-146 (on the M0 exit path). G2/R2 was ruled a known limit, and it and R3 became follow-up CAP-147. CAP-060's criteria are unchanged.
- [ ] Not met, and not needed for UAT: a gate run at `c9031a02` with the QE files inside it (expected 347 files and 9118 tests, N=0), the integration batch gate, and hosted CI, which includes macOS (R5). They come after your answer (L6).
- [ ] You have Node 26.13.0 or later, npm, git 2.28 or later and a POSIX shell, and you are not root (U5 to U7 use `chmod 555`, which does not stop root). Write your shell down in the sign-off (`ps -p $$ -o comm=`). Nobody has run this pack in zsh or on macOS, so either is new evidence.

## Test users and data

No test user is needed. capdesk is single-user, and you act as the owner with the default `interactive` profile.

All data is synthetic, and everything lives in `~/capdesk-uat-060`, outside the repository and outside any real book:

- `book/` is one scratch book, built in U1 from the example book at the candidate. It uses the made-up instruments, the made-up account `DEMO-A-0001` (`account-a.csv`) and the passive-core preset policy. U7 adds the made-up account `DEMO-B-0002` (`account-b.csv`).
- `in/g3`, `in/g4` and `in/g1` are three scratch git repositories. The steps make them and break their `.git/HEAD` or a branch file on purpose. The only commit in them is an empty one named `UAT CAP-060: one commit`, made with the throwaway identity `UAT <uat@example.invalid>`.
- The faults are typed by the steps themselves. A version folder is made read-only (`chmod 555`), and `.git/HEAD` or a branch file is overwritten with `garbage` or a made-up object id `1111…`.

Three helpers are set in U1:

- `errs` reads a `--json` answer and prints `ok`, the number of errors and warnings, each error's code, message and file, its hint, and each warning. In messages, your folder is shown as `$U`, and a process number in a temp file name as `<pid>`.
- `bookcheck <book>` prints any changed or new file (`git status`), then the number of ledger entries and commits, whether `.capdesk/lock` exists (`lock: 0` is good), and how many leftover `*.capdesk-tmp` files there are (`temp files: 0` is good).
- `phead` prints the book's current positions head, the id `.capdesk/state.yaml` names.

## Pass rule

A step passes when you see every listed result. These are fails:

- a different exit code;
- a different error code, message or count;
- a `bookcheck` line that differs: a changed or new file, a ledger or commit count that moves when it should not, `lock: 1`, or temp files above 0;
- `HEAD unchanged`, `refs unchanged`, `state.yaml unchanged` or `policy.yaml unchanged` missing, or a `cmp` line in its place;
- anything you would not want, even if it matches the list. Say which line, and why.

The `--json` answers hold `"as_of"`, which `errs` does not print. Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order, from `$U/in`. Paste them as they are. They hold no `#` comments, so zsh takes them too. `U`, the helpers and the files saved in U2 are used later, so keep the same terminal.

### U1 Setup: build the candidate and make the scratch book (entry)

```sh
U=~/capdesk-uat-060
export U
mkdir -p "$U/src" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive c9031a027bd60bd7e4d406ce3af12ce57631060d | tar -x -C "$U/src"
cd "$U/src" && npm ci && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
export PATH="$U/bin:$PATH"
command -v capdesk
errs() { node -e '
const j = JSON.parse(require("fs").readFileSync(0, "utf8"));
const t = (s) => String(s).split(process.env.U).join("$U").replace(/\.[0-9]+\.capdesk-tmp/, ".<pid>.capdesk-tmp");
console.log("ok: " + j.ok + ", errors: " + j.errors.length + ", warnings: " + j.warnings.length);
for (const e of j.errors) console.log("  " + e.code + ": " + t(e.message) + (e.file ? " (file: " + e.file + ")" : ""));
for (const e of j.errors) if (e.hint) console.log("  hint: " + e.hint);
for (const w of j.warnings) console.log("  warning " + w.code + ": " + w.message);'; }
bookcheck() { git -C "$1" status --short --untracked-files=all; echo "ledger entries: $(wc -l < "$1/.capdesk/ledger.jsonl" | tr -d ' '), commits: $(git -C "$1" rev-list --count HEAD), lock: $(ls -A "$1/.capdesk" | grep -c '^lock$'), temp files: $(find "$1" -name '*.capdesk-tmp' | wc -l | tr -d ' ')"; }
phead() { sed -n 's/^"positions": "\(.*\)"$/\1/p' "$U/book/.capdesk/state.yaml"; }
cd "$U/in" && cp "$U/src/examples/book/account-a.csv" "$U/src/examples/book/account-b.csv" "$U/src/kit/presets/passive-core/policy.yaml" .
capdesk init --book ../book
capdesk instruments set "$U/src/examples/book/instruments.yaml" --approval "UAT CAP-060: example instruments" --book ../book > /dev/null 2>&1; echo "exit $?"
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-27 --expect-head none --approval "UAT CAP-060: account A" --book ../book; echo "exit $?"
capdesk policy set policy.yaml --approval "UAT CAP-060: policy 1" --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

- `npm ci` and `npm run build` end without an error. `npm ci` may warn that `esbuild` has an install script that was not run; that is fine.
- `command -v capdesk` names `$U/bin/capdesk`.
- Then:

```
initialised a book in …/capdesk-uat-060/book
exit 0
id: sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc
file: positions/0001-3777859fada7f662.yaml
exit 0
head: sha256:823df19f43907dfbaee0edd3fbb2b639dda997a57599c6c1181bd67c6c4c6240
file: policy/0001-823df19f43907dfb.yaml
exit 0
ledger entries: 4, commits: 4, lock: 0, temp files: 0
```

### U2 init on a repository whose HEAD is garbage: refused, nothing made, git untouched (criterion 3; NFR-10)

```sh
mkdir g3 && git -C g3 init -q -b main && git -C g3 -c user.name=UAT -c user.email=uat@example.invalid -c commit.gpgsign=false commit -q --allow-empty -m "UAT CAP-060: one commit"
cp g3/.git/HEAD head.saved
git -C g3 for-each-ref > refs.before
printf 'garbage\n' > g3/.git/HEAD
cp g3/.git/HEAD head.garbage
capdesk init --json --book g3 > c3.json; echo "exit $?"
errs < c3.json
grep -c garbage c3.json
ls -A g3
cmp head.garbage g3/.git/HEAD && echo "HEAD unchanged"
cp head.saved g3/.git/HEAD
git -C g3 for-each-ref | cmp - refs.before && echo "refs unchanged"
git -C g3 rev-list --count HEAD
capdesk init --json --book g3 > c3b.json; echo "exit $?"
errs < c3b.json
```

Expected:

```
exit 1
ok: false, errors: 1, warnings: 0
  GIT_FAILED: git could not create the repository
  hint: make .git a git repository or remove it, then run init again
0
.git
HEAD unchanged
refs unchanged
1
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/g3 is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
```

What to judge:

- The folder still holds only `.git`. No `.capdesk/`, ledger or other book file was made, and the answer holds no byte of the broken HEAD (`0` lines with `garbage`).
- Once you put HEAD back (`cp head.saved`), your commit and branches are exactly as before. A second init then refuses with `INIT_TARGET_NOT_EMPTY`, the same as for any repository that has history (CAP-007). It does not say `BOOK_EXISTS`.
- Before (base `f71365a0`, measured): the first init gave `GIT_FAILED` "git could not commit the change" after it had made every book file and folder (11 entries beside `.git`). The second gave `BOOK_EXISTS`, and the half-made book had to be removed by hand.

### U3 The same with no commit, a broken branch file, then repair (criterion 4; QE's branch-file case)

```sh
mkdir g4 && git -C g4 init -q -b main
printf 'garbage\n' > g4/.git/HEAD
capdesk init --json --book g4 > c4.json; echo "exit $?"
errs < c4.json
cmp head.garbage g4/.git/HEAD && echo "HEAD unchanged"
ls -A g4
printf 'ref: refs/heads/main\n' > g4/.git/HEAD
printf 'garbage\n' > g4/.git/refs/heads/main
capdesk init --json --book g4 > c4b.json; echo "exit $?"
errs < c4b.json
ls -A g4
rm g4/.git/refs/heads/main
capdesk init --book g4; echo "exit $?"
bookcheck g4
```

Expected:

```
exit 1
ok: false, errors: 1, warnings: 0
  GIT_FAILED: git could not create the repository
  hint: make .git a git repository or remove it, then run init again
HEAD unchanged
.git
exit 1
ok: false, errors: 1, warnings: 0
  GIT_FAILED: git could not create the repository
  hint: make .git a git repository or remove it, then run init again
.git
initialised a book in …/capdesk-uat-060/in/g4
exit 0
ledger entries: 1, commits: 1, lock: 0, temp files: 0
```

What to judge: with no commit at all, a garbage HEAD is refused the same way, and so is a HEAD that is fine but names a branch file holding `garbage`. Each time nothing is made. This is your recovery path: repair git (here, remove the broken branch file), run `init` again, and you get a whole book with 1 entry, 1 commit and nothing left over.

### U4 What is not fixed: a branch that names a missing object (L1, Security R1, follow-up CAP-146)

```sh
mkdir g1 && git -C g1 init -q -b main
printf '1111111111111111111111111111111111111111\n' > g1/.git/refs/heads/main
capdesk init --json --book g1 > r1.json; echo "exit $?"
errs < r1.json
ls -A g1
capdesk init --json --book g1 > r1b.json; echo "exit $?"
errs < r1b.json
rm -rf g1
```

Expected:

```
exit 1
ok: false, errors: 1, warnings: 0
  GIT_FAILED: git could not commit the change
  hint: files and ledger are consistent; the next successful write commits them
.capdesk
.git
.gitattributes
.gitignore
imports
instruments.yaml
policy
positions
prices
reports
runs
unknowns.yaml
exit 2
ok: false, errors: 1, warnings: 0
  BOOK_EXISTS: a book already exists in $U/in/g1
  hint: pass --book <dir> with an empty directory
```

What to judge: this is a known limit, not a CAP-060 fail. You are seeing it so that you accept it knowingly. When the branch file names an object that git does not have (a damaged object store), init still makes a half-made book. That is Gap 3's old symptom with a different cause. The hint is also wrong for init, because no later write can commit here. It is the same at the base, so it is not a regression. The last line removes the folder. CAP-146 fixes it, and it is on the M0 exit path (before the M0 release).

### U5 A failed positions store leaves the head alone, and the retry lands (criterion 6; NFR-10)

`positions/` is made read-only, so the new version file cannot be written. The store re-imports account A with a later date, which needs a new version but no new import file.

```sh
H1=$(phead); echo "$H1"
cp ../book/.capdesk/state.yaml state.before
chmod 555 ../book/positions
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-28 --expect-head "$H1" --approval "UAT CAP-060: account A, a day later" --json --book ../book > c6.json 2> c6.err; echo "exit $?"
errs < c6.json
cmp state.before ../book/.capdesk/state.yaml && echo "state.yaml unchanged"
ls ../book/positions
bookcheck ../book
capdesk doctor --book ../book; echo "exit $?"
chmod 755 ../book/positions
capdesk positions import account-a.csv --account DEMO-A-0001 --as-of 2026-11-28 --expect-head "$H1" --approval "UAT CAP-060: account A, a day later" --book ../book; echo "exit $?"
phead
bookcheck ../book
capdesk doctor --book ../book; echo "exit $?"
```

Expected:

```
sha256:3777859fada7f6629dbf912a7dd1703b3cf9d9259a88df881495795d95c837bc
exit 1
ok: false, errors: 1, warnings: 0
  INTERNAL_ERROR: EACCES: permission denied, open '$U/book/positions/.0002-8e7a6d97e3701eb0.yaml.<pid>.capdesk-tmp'
state.yaml unchanged
0001-3777859fada7f662.yaml
ledger entries: 4, commits: 4, lock: 0, temp files: 0
no findings (4 ledger entries, 10 ledgered paths)
exit 0
id: sha256:8e7a6d97e3701eb084b919eb11d0fe6edcafa88ea5b51daede4a61fd6bcce512
file: positions/0002-8e7a6d97e3701eb0.yaml
exit 0
sha256:8e7a6d97e3701eb084b919eb11d0fe6edcafa88ea5b51daede4a61fd6bcce512
ledger entries: 5, commits: 5, lock: 0, temp files: 0
no findings (5 ledger entries, 11 ledgered paths)
exit 0
```

What to judge:

- After the fault, the book is exactly as before. `state.yaml` still names V1, the ledger and commits are unchanged, and there is no lock, temp file or new file. Doctor finds nothing.
- The fault itself still shows as `INTERNAL_ERROR` with exit 1, as it did before. The ticket keeps that ("the call fails as it does today"). The message carries an absolute path, and `c6.err` holds a stack trace. That is L7, not this ticket.
- Once the folder is writable again, the same command lands: 1 more entry, 1 more commit, the head names the new version, and doctor is clean.
- Before (base, measured): `state.yaml` was already changed to name `0002`, which did not exist. The same retry was refused with `FILE_MODIFIED` at `.capdesk/state.yaml` plus `OUT_OF_BAND_PENDING`, until you restored `state.yaml` from git by hand.
- This is criterion 6's outcome through `positions import`. That command builds its change set with the same `planScoped` and writes it with the same writer. The store function that criterion 6 names, `storeScopedVersion`, has no command of its own, so the criterion as written is on test evidence.

### U6 A failed policy set leaves both pointers alone, and the retry lands (criterion 7 (iii); NFR-01)

`policy set` writes `.capdesk/state.yaml`, `policy.yaml` and the new `policy/0002-…` in one change set. Here `policy/` is read-only.

```sh
sed 's/abs_pp: 5,/abs_pp: 4,/' policy.yaml > policy-2.yaml
cp ../book/.capdesk/state.yaml state.before
cp ../book/policy.yaml policy.before
chmod 555 ../book/policy
capdesk policy set policy-2.yaml --approval "UAT CAP-060: policy 2" --json --book ../book > c7.json 2> c7.err; echo "exit $?"
errs < c7.json
cmp state.before ../book/.capdesk/state.yaml && echo "state.yaml unchanged"
cmp policy.before ../book/policy.yaml && echo "policy.yaml unchanged"
bookcheck ../book
chmod 755 ../book/policy
capdesk policy set policy-2.yaml --approval "UAT CAP-060: policy 2" --book ../book; echo "exit $?"
tail -n 1 ../book/.capdesk/ledger.jsonl | node -e 'for (const f of JSON.parse(require("fs").readFileSync(0, "utf8")).files) console.log(f.op + " " + f.path)'
bookcheck ../book
```

Expected:

```
exit 1
ok: false, errors: 1, warnings: 0
  INTERNAL_ERROR: EACCES: permission denied, open '$U/book/policy/.0002-a3c4d67496afd395.yaml.<pid>.capdesk-tmp'
state.yaml unchanged
policy.yaml unchanged
ledger entries: 5, commits: 5, lock: 0, temp files: 0
head: sha256:a3c4d67496afd395231d12a921bdcb62b4cb99c8b5a30b8ae7d79eca8008f657
file: policy/0002-a3c4d67496afd395.yaml
exit 0
write .capdesk/state.yaml
write policy.yaml
write policy/0002-a3c4d67496afd395.yaml
ledger entries: 6, commits: 6, lock: 0, temp files: 0
```

What to judge: after the fault, neither pointer moved. Once `policy/` is writable, the same command lands, and the ledger entry still lists its 3 files in the same order as before. The write order changed, but what is recorded did not. That the whole ledger line is byte for byte the base's is on test evidence (L5). Before (base, measured): both `state.yaml` and `policy.yaml` were left changed, naming a policy that was never stored, and the retry was refused until you restored both.

### U7 A failed import of a new file leaves one orphan; you move it out and carry on (L4, Security R4), then the end state

Account B's CSV is new to the book, so its import also stores `imports/<id16>.csv`. That file is written before the version, so a version fault leaves it behind.

```sh
H2=$(phead)
chmod 555 ../book/positions
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head "$H2" --approval "UAT CAP-060: account B" --json --book ../book > o1.json 2> o1.err; echo "exit $?"
errs < o1.json
chmod 755 ../book/positions
bookcheck ../book
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head "$H2" --approval "UAT CAP-060: account B" --json --book ../book > o2.json; echo "exit $?"
errs < o2.json
capdesk doctor --book ../book; echo "exit $?"
mv ../book/imports/d3779aae5a36b7cf.csv "$U/moved-out.csv"
capdesk positions import account-b.csv --account DEMO-B-0002 --as-of 2026-11-27 --expect-head "$H2" --approval "UAT CAP-060: account B" --book ../book; echo "exit $?"
cmp "$U/moved-out.csv" ../book/imports/d3779aae5a36b7cf.csv && echo "same bytes as the moved-out file"
capdesk doctor --book ../book; echo "exit $?"
bookcheck ../book
```

Expected:

```
exit 1
ok: false, errors: 1, warnings: 0
  INTERNAL_ERROR: EACCES: permission denied, open '$U/book/positions/.0003-51b861facf2ccbe9.yaml.<pid>.capdesk-tmp'
?? imports/d3779aae5a36b7cf.csv
ledger entries: 6, commits: 6, lock: 0, temp files: 0
exit 2
ok: false, errors: 1, warnings: 1
  FILE_UNTRACKED: the entry is not in the ledger (file: imports/d3779aae5a36b7cf.csv)
  hint: the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again
  warning OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
capdesk: FILE_UNTRACKED: the entry is not in the ledger (file: imports/d3779aae5a36b7cf.csv)
  hint: the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again
exit 2
id: sha256:51b861facf2ccbe9613c80946cac48f3acb41aa2440736789e2025a59695003e
file: positions/0003-51b861facf2ccbe9.yaml
exit 0
same bytes as the moved-out file
no findings (7 ledger entries, 14 ledgered paths)
exit 0
ledger entries: 7, commits: 7, lock: 0, temp files: 0
```

What to judge:

- The head, the ledger and git are still untouched. The one thing left behind is the new import file, which is a copy of your CSV. It is not recorded, and both the retry and doctor name it, with the hint to move it out. After you move it out, the same command lands, and the stored import file is byte for byte the one you moved out.
- This is the "at most an orphan" outcome the ticket accepts. QE measured a related case (G4, Security R4, INFO): a fault on the pointer write leaves an orphan version, with the same refusal and the same remedy. It fails closed and is reported, but the retry does not work until you act. Before (base, measured), the same fault also left `state.yaml` naming a missing version.
- End state: doctor is clean, and the book has 7 entries and 7 commits, with nothing left over.

### On test evidence only (not re-run in this pack)

These cannot be triggered from the command line without a test seam:

- **Gap 2, criteria 1, 2 and 10 (a) to (e).** They need a delete, and M0 has no delete command (ADR-0009). Only a test command given to the writer library can delete. `test/core/book/cap060-gap2.test.ts` (6 tests) covers criteria 1, 2 and 10 (a) to (d). It shows the recovering write and the next 3 each exit 0 with 1 commit and 0 `UNCOMMITTED`, and an untracked or ignored owner file under `d/` is never staged and stays byte-identical. `cap060-gap2-seam.test.ts` (4 tests) covers 10 (e): a failed or timed-out `ls-tree -r` read gives exactly the `GIT_FAILED` pair, and in doctor exactly 1 `GIT_FAILED` and 0 `UNCOMMITTED`. `cap060-qe.test.ts` adds a nested `d/sub/x`, the empty tree, a gitlink and G2's owner folder.
- **N3, criteria 8 and 9.** They need a ledgered, committed version file with a number of 32 or more digits, and `ledger adopt` refuses every file under `positions/` and `policy/`. `cap060-width.test.ts` (7 tests) covers them: the 233-digit plant refuses with 1 `FILE_MODIFIED` naming it, nothing is thrown or written, and the store writes `0002` once the plant is removed. D = 32: a 32-digit number stores n + 1, and 32 nines or a 33-digit number refuses, in `positions/` and through `policy set`. `cap060-qe.test.ts` adds a zero-padded 33-digit number of value 1. An unrecorded planted file was already refused by the out-of-band scan before this ticket (`FILE_UNTRACKED`, `OUT_OF_BAND_PENDING`), so it is not a CAP-060 case.
- **Criterion 6 as written, and criterion 7 (i) and (ii), with the byte-for-byte ledger lines.** These run through `storeScopedVersion` and a test command, and need the base's exact ledger line for the same clock. `cap060-write-order.test.ts` (4 tests) covers them. QE re-captured both lines independently at the base: 2/2 equal (NFR-01).
- **Criteria 3 and 4 in the test suite, and QE's 4 HEAD variants.** These are `cap060-init-head.test.ts` (2 tests) and `cap060-qe-init.test.ts` (4 tests: an empty HEAD, `ref: garbage`, HEAD as a folder, and a broken branch file).
- **Criterion 5 (no regression).** Gate 353ccc61 at `d6952244` gave 9107/9107 with N=0, and lint, typecheck, build and `npm test` were green. QE re-ran 12 named criterion-5 files singly at `c9031a02`: 232/232. No merged test was edited (`git diff --diff-filter=MDR f71365a0 c9031a02 -- test` is empty).
- **Red at the base.** The engineer's 23 tests were each red at base. Of QE's 11 tests, 9 were red at base; the other 2 are limit pins that hold at base by design.

If you want to see these tests pass yourself, this optional step runs the 7 CAP-060 files one at a time on one core. The UAT Planner ran exactly these on 2026-12-14 at the candidate, and 2, 4, 6, 4, 7, 7 and 4 passed (34 of 34). Run it in `$U/src` after U1. Do not run the full suite here: it needs the suite lock, and the integration batch runs it.

```sh
cd "$U/src"
for f in test/cli/cap060-init-head.test.ts test/cli/cap060-qe-init.test.ts test/core/book/cap060-gap2.test.ts test/core/book/cap060-gap2-seam.test.ts test/core/book/cap060-qe.test.ts test/core/book/cap060-width.test.ts test/core/book/cap060-write-order.test.ts; do taskset -c 0 timeout 300 npx vitest run "$f" --coverage.enabled=false; done
```

On macOS there is no `taskset`; leave it out.

## Criteria coverage

- Shown by a scenario: 3 (U2); 4 and QE's branch-file case, with the repair (U3); 6, its outcome through `positions import` (U5); 7 (iii), its fault half and the `files` order (U6); NFR-10, a refused init and a failed store each leave the book unchanged (U2, U3, U5, U6, U7); the known limit R1 (U4) and the orphan case R4 (U7).
- On test evidence only: 1, 2 and 10 (no delete command); 8 and 9 (no way to plant a ledgered version file); 6 as written and 7 (i), (ii) and the ledger bytes; 5. QE checked criteria 1 to 10 (ec146d33). Security/NFR covered ASVS L1, NFR-01, 03, 10, 14 and 15 (a836d32a).

## Known limitations and out of scope (read before you answer)

None is a CAP-060 fail. R1 to R3 are LOW and were accepted under your delegation (Orchestrator d9133251). You may overrule any of them.

- **L1. R1 (QE G1), LOW, pre-existing: init still half-makes a book when a branch names an object git does not have.** You saw it in U4. It needs a damaged object store. It fails visibly, and no file of yours is at risk, because init runs only on a folder holding nothing but `.git`. Cleanup is manual. Not measured: what the failed genesis commit leaves under `.git/` (UNKNOWN - verify). Fix: **CAP-146** (Backlog, S, P2, on the M0 exit path; deadline before the M0 release). It also carries G1b: a broken branch file that sorts first could hide real history (UNKNOWN - verify; a QE probe is routed).
- **L2. R2 (QE G2), LOW, latent: a folder of yours at a deleted path, with no recorded file under it, keeps the delete from ever committing.** The first write after it reports the `GIT_FAILED` pair, although its commit lands, and doctor keeps `UNCOMMITTED` at that path. Your file is never staged (NFR-14 holds), and the candidate is better than base, which staged your file and jammed every write. It cannot happen in M0 (no delete command). BA/PM ruled it a known limit of CAP-060. Fix: **CAP-147** (Backlog, S, P3; deadline before the first command that can delete, and a hard prerequisite for it).
- **L3. R3 (Security), LOW, pre-existing, latent: a symbolic link you put at a deleted path is committed by the next write.** The writer reports the `GIT_FAILED` pair, and doctor reports `UNCOMMITTED` and `FILE_UNTRACKED` at it. It is the same at the base. A write through that link is refused (`PATH_REFUSED`), so nothing is written outside the book. Fix: folded into **CAP-147** (one rule: at a deleted path, stage only the removal).
- **L4. R4 (QE G4), INFO, and the U7 case: a failed store can leave one orphan file**, an unrecorded version or import file. It blocks the next store (`FILE_UNTRACKED`, `OUT_OF_BAND_PENDING`) until you move it out, and doctor's hint says so. It fails closed and is reported. The base was worse: a pointer naming a missing version. Reporting the orphan belongs to CAP-008, and this ticket does not change it. The U7 import-file case was measured by the UAT Planner. It has the same shape as G4 and is not separately ticketed.
- **L5. QE G3, INFO: surviving mutants.** M2 (the second git check is redundant) and M14 (`files` order, sorted by the ledger anyway) are equivalent. M20 (`stat` in place of `lstat`) is the R3 surface, with no test for it yet; CAP-147 takes it.
- **L6. No full-suite run at `c9031a02` yet (UNKNOWN - verify).** The gate at `d6952244` passed. With the QE files it should be 347 files and 9118 tests, N=0. The integration batch gate covers it after your answer. Hosted CI has not run. **R5:** macOS git behaviour for the corrupt-HEAD init and the folder-for-file commit was not measured. The Orchestrator checks it at the macOS CI run on merge.
- **L7. Out of scope: the raw error text.** In U5 to U7 the fault is `INTERNAL_ERROR`, whose message holds an absolute path and the system error, with a stack trace on stderr. That is unchanged and belongs to Compliance C2, which rides with CAP-065. The ticket keeps "the call fails as it does today".
- **L8. Out of scope, unchanged:** repairing a broken `.git/HEAD` (init refuses, and you repair it); repairing a head that already names a missing version (git restores it); any delete command; CAP-061 (inherited `GIT_*` variables); CAP-067 (the unbounded head read).
- **L9. No E-lines and no docs change:** no existing test was edited, and `docs/commands.md` is unchanged. There is nothing to sign besides your answer. Compliance: `compliance_regime: []`, and no new data or flow (Security).
- **L10. Not rehearsed (UNKNOWN - verify):** zsh, because the blocks have no `#` comments and no bash-only syntax; macOS, where you should leave `taskset` out of the optional step. U5 to U7 do not work as root, because root can write a `chmod 555` folder, so the store would just land. If your global git config sets hooks (`core.hooksPath`), U2's commit may run them.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-060 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **The QE files ride with the ticket:** the batch merges `grugops/qe-CAP-060` (`c9031a02`), so both QE test files merge with the product commit (Security: "batch them together").
3. **Gate:** the full suite with coverage runs green in the integration batch, with 0 skipped and all 7 CAP-060 test files inside it (closes L6).
4. **Overlap:** a trial merge (`git merge-tree`) of `c9031a02` with local main `f77493e4` is clean (UAT Planner, 2026-12-14). The base `f71365a0` has the same `src/`, `test/`, `docs/` and `package.json` as that main. QE found merge-tree clean against CAP-083 (`bee62b88`, which shares `versions.ts`), CAP-145 and batch 47 (`git.ts`, `writer.ts`). Whichever of CAP-060 and CAP-083 merges second merges forward and re-checks.
5. **Hosted CI**, macOS included (R5), is green on the pushed main before CAP-060 moves to Done. Then the two CAP-060 branches are deleted (your standing rule).
6. **Follow-ups:** CAP-146 is due before the M0 release, and CAP-147 before the first delete command. CAP-060 being Done is a hard prerequisite for any unattended, scheduled or monitor-profile run (ticket scope).

## Exit criteria

- U1 to U7 each pass, or you accept a named difference in your notes.
- You have read L1 to L10 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-060 stays In UAT, and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-060`, outside the repository and outside any real book. To undo all of it, run `chmod -R u+w ~/capdesk-uat-060 && rm -rf ~/capdesk-uat-060`. The `chmod` matters if you stopped between a `chmod 555` and its `chmod 755`. No branch, ticket, board or real book is touched.
- If you hold, the candidate stays unmerged on its branches, CAP-060 stays In UAT, and the Orchestrator routes a fix round. Nothing needs reverting.
- After a merge, a rollback is a revert of the CAP-060 merge commit. The writer would go back to pointers first, init to no git check, and so on. The change adds no stored format, and ledger lines are byte-identical, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 setup built; the book has 4 entries and 4 commits
- [ ] U2 a garbage HEAD with 1 commit: `GIT_FAILED`, only `.git` left, HEAD and refs unchanged; the second init is `INIT_TARGET_NOT_EMPTY`
- [ ] U3 a garbage HEAD with no commit, and a broken branch file: both refused with nothing made; after the repair, a whole book (1 entry, 1 commit)
- [ ] U4 seen and understood: the missing-object case still half-makes a book (R1, CAP-146)
- [ ] U5 a failed positions store: `state.yaml`, ledger and commits unchanged, doctor clean; the retry lands (5 and 5)
- [ ] U6 a failed policy set: `state.yaml` and `policy.yaml` unchanged; the retry lands with the 3 files in order (6 and 6)
- [ ] U7 a failed import leaves one orphan import file; after you move it out, the retry lands; doctor clean (7 and 7)
- [ ] Limitations L1 to L10 read and accepted, including R1 to R3 (LOW) and R4 (INFO) under your delegation
- [ ] Before-merge conditions understood (QE files ride along, batch gate, CAP-083 order, hosted CI with macOS, CAP-146 and CAP-147 deadlines)

Acceptance question:

"Olger, do you accept CAP-060 (writer and init recovery hardening: init refuses an unusable git HEAD and makes no book file; a failed version write leaves the head, policy.yaml and the ledger as they were; a failed delete is committed by a later write under the same name without staging your files; version numbers are capped at 32 digits) at candidate c9031a027bd60bd7e4d406ce3af12ce57631060d on grugops/qe-CAP-060 (product head d69522444fb963ba6fb2c4f80c88b348a715bf35 on grugops/ticket-to-pr-CAP-060), on the evidence of scenarios U1 to U7 and of criteria 1, 2, 5, 8, 9 and 10 (and 6 and 7 as written) on test evidence, with limitations L1 to L10 (R1 to R3 LOW and R4 INFO under your delegation, with R1 carried by CAP-146 and R2 and R3 by CAP-147; no gate run at c9031a02 yet; no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-083, CAP-060: accept both - Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 47 (merged at bde19d9c, after CAP-083). R1 carried by CAP-146, R2/R3 by CAP-147. |
