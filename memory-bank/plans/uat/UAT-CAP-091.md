# UAT-CAP-091: init names the errno when the target directory cannot be searched or read, owner acceptance pack

- Ticket: CAP-091 (memory-bank/plans/tickets/CAP-091.md). 4 criteria. Size S, P3. Ready for UAT. It is the follow-up to CAP-087's Security risk R3.
- Candidate: `58d2da61128770b990aa74afbf34495c604a136b` on `grugops/qe-CAP-091`. It holds the product head `9947459996f1e396efafdf688cec42600a0715a5` on `grugops/ticket-to-pr-CAP-091`, which is one commit: `src/core/book/init.ts` (+37 -6), one sentence in `docs/commands.md`, and 1 new test file (10 tests). The QE commit on top adds 1 test file (13 tests) and nothing else. Both are cut from `main` `f77493e4`.
- Before-picture: today's local `main`, `0ef0a04896f1c2f2ab84531497ad234a13bbe8a7`. It holds batches 47 and 48 (CAP-060, CAP-146), which the candidate does not. Those change `git.ts` only, which init reaches only after CAP-091's checks pass.
- Gate: **PASSED at the product head 99474599** (gate-cap091): 9094/9094 tests in 341 files, N=0 skipped, skip-integrity 0, `npm test` 0. Coverage was 98.11/94.55/99.04/98.77. The QE file (13 tests) has not yet been in a full run (QE G1). That closes at the batch gate; see "Before merge".
- Accepting human: the owner, Olger Oeselg. No agent signs this pack.
- Written by the UAT Planner on 2026-12-14 (task `cap091-uat`). The pack note carries the ref `UAT-CAP-091`.
- Rehearsal: the UAT Planner ran U1 to U5 twice on 2026-12-14, end to end and in order: once under `sh` (dash) and once under `bash`, on Linux as uid 1000 with Node v26.14.0, npm 11.21.3 and git 2.53.0. Each run used a fresh scratch folder outside the repository, including U1's `git archive`, `npm ci` and both builds. Both runs took the blocks out of this file as written, replacing only `U` and the checkout path. Every expected line below was seen in both. The rehearsal is not a sign-off.
- Time for you: about 10 minutes. Most of it is U1's `npm ci` and the two builds.

## Goal

`capdesk init` first checks that the target folder is empty and holds no book. When the folder's permissions stop capdesk from looking inside it, today's `main` gives a bad answer:

1. **A folder that cannot be listed** (mode 000, 0100 or 0300): `INTERNAL_ERROR`, exit 1, with Node's `scandir` text, the absolute path and a stack trace of capdesk's internals.
2. **A folder that can be listed but not searched** (mode 0600 or 0644): init goes on to git, which fails, and you get `GIT_FAILED` with the hint "make .git a git repository or remove it". The fault is the folder's permissions, not `.git`.

Now both are one refusal: `INIT_TARGET_NOT_EMPTY`, exit 2, message `cannot check the target directory (<ERRNO>): <dir>`, hint `check that the directory can be read and searched, then run the command again`, no entries, no stack. Nothing is written, and git is not run. No new error code, command or stored format is added.

You are judging this: when capdesk cannot look inside the folder, does it say so plainly, name the system error, and write nothing? And does a normal init still work?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Architect line ADR-0026 gf-arch55 fixes the code, exit, message and hint.
- [x] Tech Lead plan 51525715: mid, 0 E-lines.
- [x] Engineer `99474599` (notes 357f5b2e, af776832): 10 new tests, 6 red at base, all green at head.
- [x] QE/E2E PASS_WITH_GAPS (note 17112889): 13 QE tests at `58d2da61`, 10 red at base; 12 of 13 mutants killed (M4 is equivalent). G2 and G4 accepted LOW under your delegation (ecadf64c).
- [x] Security/NFR PASS_WITH_RISKS, no required fix (note 9854f101). CAP-087 R3 is closed. R-1 accepted LOW, R-2 and R-3 INFO.
- [x] Gate at the product head passed (above).
- [ ] You run this as a normal user, **not as root**. Root ignores folder permissions, so every chmod step would give a wrong picture. U1 prints `not root`; if it does not, stop.
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`).

## Test users and data

No test user is needed: capdesk is single-user. All data is synthetic and lives in `~/capdesk-uat-091`, outside the repository and any real book. U1 builds two capdesk commands:

- `capdesk` is the candidate.
- `capdesk-main` is a build of today's `main` (`0ef0a048`), used only to show you the before-picture. Both builds use the same dependencies.

The steps make empty scratch folders and set their mode with `chmod`. Folders starting `b` are for `main`, folders starting `c` for the candidate. Each step puts the modes back to 755 at its end, so `rm -rf` works afterwards.

U1 also sets three helpers:

- `errs` prints a `--json` answer: `ok`, the counts, each error's code, message and hint, and the number of `entries`. Your folder shows as `$U`, and U4's very long folder name shows as `/<long path>`.
- `gone <dir>...` counts what is inside the folders after the run. `entries left: 0` means nothing was written.
- `longdir <dir>` makes a folder whose full path is exactly 4090 bytes, so `<dir>/.capdesk` is longer than Linux allows (4095), and prints its path.

## Pass rule

A step passes when you see every listed line. These are fails: a different exit code, error code, message or hint; any `stack:` or `scandir` text from the candidate; `entries left` above 0 after a refusal; or anything you would not want, even if it matches. Say which line, and why.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too. Keep the same terminal: `U` and the helpers are used throughout.

### U1 Setup: build the candidate and main (entry)

```sh
U=~/capdesk-uat-091
export U
[ "$(id -u)" != 0 ] && echo "not root"
mkdir -p "$U/src" "$U/main" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 58d2da61128770b990aa74afbf34495c604a136b | tar -x -C "$U/src"
git archive 0ef0a04896f1c2f2ab84531497ad234a13bbe8a7 | tar -x -C "$U/main"
cd "$U/src" && npm ci && npm run build
cd "$U/main" && ln -s "$U/src/node_modules" node_modules && npm run build
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/main" > "$U/bin/capdesk-main" && chmod +x "$U/bin/capdesk-main"
export PATH="$U/bin:$PATH"
command -v capdesk
command -v capdesk-main
cmp "$U/src/package-lock.json" "$U/main/package-lock.json" && echo "same dependencies"
errs() { node -e '
const j = JSON.parse(require("fs").readFileSync(0, "utf8"));
const show = (s) => String(s).split(process.env.U).join("$U").replace(/(\/d{20,})+/g, "/<long path>");
console.log("ok: " + j.ok + ", errors: " + j.errors.length + ", warnings: " + j.warnings.length);
for (const e of j.errors) console.log("  " + e.code + ": " + show(e.message));
for (const e of j.errors) if (e.hint) console.log("  hint: " + e.hint);
if (j.data && j.data.entries) console.log("  entries: " + j.data.entries.length);'; }
gone() { echo "entries left: $(find "$@" -mindepth 1 | wc -l | tr -d ' ')"; }
longdir() { node -e '
const fs = require("fs"), path = require("path");
let d = path.resolve(process.argv[1]); fs.mkdirSync(d);
for (;;) { const r = 4090 - Buffer.byteLength(d); if (r === 0) break;
  const n = r <= 201 ? r - 1 : Math.min(200, r - 102);
  d = path.join(d, "d".repeat(n)); fs.mkdirSync(d); }
console.log(d);' "$1"; }
cd "$U/in"
```

Expected: `not root` first. `npm ci` and both builds end without an error (`npm ci` may warn that `esbuild` has an install script that was not run; that is fine). Then:

```
…/capdesk-uat-091/bin/capdesk
…/capdesk-uat-091/bin/capdesk-main
same dependencies
```

### U2 A folder that cannot be listed (000 and 0300): a plain refusal, not a crash (criterion 1; before and after)

```sh
mkdir b000 c000 b300 c300
chmod 000 b000 c000
chmod 0300 b300 c300
capdesk-main init --book b000 2> b2.txt; echo "exit $?"
head -n 1 b2.txt | sed "s#$U#\$U#g"
grep -c '  stack:' b2.txt
capdesk init --book c000 2> c2.txt; echo "exit $?"
sed "s#$U#\$U#g" c2.txt
grep -c -e '  stack:' -e scandir c2.txt
capdesk-main init --book b300 2> b2b.txt; echo "exit $?"
head -n 1 b2b.txt | sed "s#$U#\$U#g"
capdesk init --json --book c300 > c2.json; echo "exit $?"
errs < c2.json
chmod 755 b000 c000 b300 c300
gone b000 c000 b300 c300
```

Expected:

```
exit 1
capdesk: INTERNAL_ERROR: EACCES: permission denied, scandir '$U/in/b000'
10
exit 2
capdesk: INIT_TARGET_NOT_EMPTY: cannot check the target directory (EACCES): $U/in/c000
  hint: check that the directory can be read and searched, then run the command again
0
exit 1
capdesk: INTERNAL_ERROR: EACCES: permission denied, scandir '$U/in/b300'
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: cannot check the target directory (EACCES): $U/in/c300
  hint: check that the directory can be read and searched, then run the command again
  entries: 0
entries left: 0
```

What to judge:

- **Before (main):** an internal error, exit 1, with Node's `scandir` text and 10 `stack:` lines of capdesk's internals (the count can differ on another Node version; any number above 0 is the before-picture).
- **After (candidate):** exit 2, one error that names the system error `EACCES` and your folder last, a hint about the folder's permissions, no `stack:` and no `scandir` (`0`). The same for 0300 in `--json`, with no entries. All four folders are still empty.

### U3 A folder that can be listed but not searched (0644 holding only `.git`, and empty 0600): no more `GIT_FAILED` (criterion 2; before and after)

```sh
mkdir -p b644/.git c644/.git b600 c600
chmod 0644 b644 c644
chmod 0600 b600 c600
capdesk-main init --book b644; echo "exit $?"
capdesk init --book c644 2> c3.txt; echo "exit $?"
sed "s#$U#\$U#g" c3.txt
grep -c 'make .git a git repository' c3.txt
capdesk-main init --book b600; echo "exit $?"
capdesk init --json --book c600 > c3.json; echo "exit $?"
errs < c3.json
chmod 755 b644 c644 b600 c600
find b644 c644 | sort
gone b644/.git c644/.git b600 c600
```

Expected:

```
capdesk: GIT_FAILED: git could not create the repository
  hint: make .git a git repository or remove it, then run init again
exit 1
exit 2
capdesk: INIT_TARGET_NOT_EMPTY: cannot check the target directory (EACCES): $U/in/c644
  hint: check that the directory can be read and searched, then run the command again
0
capdesk: GIT_FAILED: git could not create the repository
  hint: make .git a git repository or remove it, then run init again
exit 1
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: cannot check the target directory (EACCES): $U/in/c600
  hint: check that the directory can be read and searched, then run the command again
  entries: 0
b644
b644/.git
c644
c644/.git
entries left: 0
```

What to judge:

- **Before (main):** `GIT_FAILED`, exit 1, telling you to fix or remove `.git`, which is not the problem.
- **After (candidate):** the same refusal as U2, naming `EACCES` and the folder, and the `.git` hint appears 0 times. Git is never run: each `.git` is still the empty folder you made, and nothing else appeared.

### U4 A path too long for the system (ENAMETOOLONG): named, refused, nothing written (QE edge; before and after)

```sh
LB=$(longdir long-b)
LC=$(longdir long-c)
echo "${#LB} ${#LC}"
capdesk-main init --json --book "$LB" > b4.json; echo "exit $?"
errs < b4.json
capdesk init --json --book "$LC" > c4.json; echo "exit $?"
errs < c4.json
gone "$LB" "$LC"
```

Expected:

```
4090 4090
exit 1
ok: false, errors: 1, warnings: 0
  GIT_FAILED: git could not create the repository
  hint: make .git a git repository or remove it, then run init again
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: cannot check the target directory (ENAMETOOLONG): $U/in/long-c/<long path>
  hint: check that the directory can be read and searched, then run the command again
  entries: 0
entries left: 0
```

What to judge: the error is the one the system gave (`ENAMETOOLONG`, not a fixed `EACCES`), exit 2, and nothing is written. `main` gave `GIT_FAILED` here. The hint talks about reading and searching, which does not fit a too-long path (L2). The 4090-byte length is for Linux; on macOS, where paths stop at 1024 bytes, `longdir` itself fails (L5).

### U5 Control: a normal init still works, and a book you cannot list is still `BOOK_EXISTS` (criterion 3)

```sh
mkdir empty-b empty-c
capdesk-main init --book empty-b > b5.txt; echo "exit $?"
capdesk init --book empty-c > c5.txt; echo "exit $?"
sed "s#$U#\$U#g" b5.txt c5.txt
ls -A empty-c | wc -l | tr -d ' '
git -C empty-c log --format=%s
capdesk init --book missing-c > c5b.txt; echo "exit $?"
sed "s#$U#\$U#g" c5b.txt
chmod 0100 empty-c
capdesk init --json --book empty-c > c5.json; echo "exit $?"
errs < c5.json
chmod 755 empty-c
git -C empty-c status --porcelain | wc -l | tr -d ' '
```

Expected:

```
exit 0
exit 0
initialised a book in $U/in/empty-b
initialised a book in $U/in/empty-c
12
capdesk: init
exit 0
initialised a book in $U/in/missing-c
exit 2
ok: false, errors: 1, warnings: 0
  BOOK_EXISTS: a book already exists in $U/in/empty-c
  hint: pass --book <dir> with an empty directory
0
```

What to judge: init in an empty folder makes a whole book (12 entries: `.git` plus 11 book files) with 1 commit, on `main` and on the candidate alike. A folder that does not exist yet is created and made a book. A book whose root you can search but not list (0100) is still recognised as a book (`BOOK_EXISTS`), not refused as "cannot check", and nothing in it changed (`0`).

## Criteria coverage

- Shown by a scenario: criterion 1 at 000 and 0300 (U2), criterion 2 at 0644 with `.git` and empty 0600 (U3), part of criterion 3 (U5: empty, missing, a book at 0100). U4 is a QE edge (any errno is named). NFR-10: a refused init writes nothing (`entries left: 0` in U2 to U4). NFR-14: no Node message text (U2, `0`).
- On test evidence: criterion 1 at 0100 and a book root at 000, criterion 2 at empty 0644, the rest of criterion 3 (an empty git repository, `.capdesk/` present, a non-empty folder) and criterion 4 (the gate above, 9094/9094, N=0; no existing test edited; red-before-fix shown by the engineer and QE). Snapshot equality of every entry under the parent was measured by QE (17112889) and Security (9854f101, probes P1 to P3).

## Known limitations and out of scope (read before you answer)

None is a CAP-091 fail. R-1 and QE G2 were accepted LOW under your delegation (ecadf64c); R-2 and R-3 are INFO. You may overrule.

- **L1. R-1, LOW, pre-existing (the same on `main`), not a regression.** An empty `--book` whose path is 4060 to 4086 bytes long gets `GIT_FAILED`, exit 1, with no stack, and from 4060 to 4082 bytes git leaves a `.git` folder in your empty target. Security measured identical results on `main`. At 4087 bytes and above (U4) the candidate now refuses cleanly. `docs/commands.md` promises only that `GIT_FAILED` creates no `.capdesk/`, and that holds. BA/PM decides whether to fold it into CAP-092 (another `GIT_FAILED` path) or leave it on record.
- **L2. R-2, INFO (QE G4).** For `ENAMETOOLONG` the fixed hint ("can be read and searched") does not fit the fault (U4). ADR-0026 gf-arch55 fixes the hint text, so it is not changed here.
- **L3. R-3, INFO.** The checks and the writes are check-then-act on your own folder by a single-user local CLI. Abusing the gap needs write access to that folder. Unchanged by this ticket.
- **L4. QE G2: the race branch is not tested.** Step 4 treats `ENOTDIR` like "no book". That happens only if the folder is swapped for a file between two checks, so no test reaches it (mutant M4 is equivalent). Security reasoned that every race outcome ends in a refusal, never a write; this was reasoned, not run.
- **L5. QE G3, UNKNOWN - verify: macOS.** On macOS the system error for these modes is still assumed to be `EACCES`, and the too-long-path case has not run there. The hosted macOS CI run after merge checks the test files. This pack has not been run in zsh or on macOS.
- **L6. Out of scope, unchanged:** a target whose parent cannot be searched still gives `INTERNAL_ERROR` (CAP-079), and an empty target at 0500 (readable and searchable, not writable) still gives `GIT_FAILED` with the `.git` hint (CAP-092, which waits for this ticket). One visible change with the same code: a non-empty target at 0644 or 0600 now gets the new message with no entries, where `main` listed them. No test pinned that case.
- **L7. No E-lines.** No existing test is edited (`git diff --diff-filter=MDR f77493e4 58d2da61 -- test` is empty). The one docs change is a sentence in the `init` paragraph of `docs/commands.md`. There is nothing to sign besides your answer.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator merges only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **The QE file rides along:** merge `grugops/qe-CAP-091` (`58d2da61`). It contains the product commit `99474599`.
3. **Onto today's `main`:** `git merge-tree --write-tree main 58d2da61` is clean (exit 0). Security's trial merge onto `c1a86936` auto-merged `docs/commands.md` only, and 84 related tests passed on the merged tree. `main` has no source, test or docs change since `c1a86936`.
4. **Gate (QE G1):** the integration batch's full suite runs green with both CAP-091 test files inside it, N=0.
5. **Hosted CI**, macOS included (L5), is green on the pushed `main` before CAP-091 moves to Done. Then its two branches are deleted (your standing rule). CAP-092 can then be pulled.

## Exit criteria

- U1 to U5 each pass, or you accept a named difference in your notes.
- You have read L1 to L7 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions. On "hold", CAP-091 stays in UAT, and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-091`. Every step puts its folder modes back, so `rm -rf ~/capdesk-uat-091` undoes it all. No branch, board or real book is touched.
- If you hold, the candidate stays unmerged on its branches, and nothing needs reverting.
- After a merge, a rollback is a revert of the CAP-091 merge commit. init goes back to the `INTERNAL_ERROR` and `GIT_FAILED` answers above. No stored format changes, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 `not root`; both builds made; `same dependencies`
- [ ] U2 main crashes with `scandir` and a stack; the candidate refuses with exit 2, names `EACCES` and the folder, 0 stack or scandir lines, nothing written
- [ ] U3 main says `GIT_FAILED` with the `.git` hint; the candidate refuses with `EACCES`, the `.git` hint 0 times, `.git` untouched
- [ ] U4 a too-long path is refused with `ENAMETOOLONG`, exit 2, nothing written
- [ ] U5 a normal init works on both builds; a missing folder is made a book; a book at 0100 is still `BOOK_EXISTS`
- [ ] Limitations L1 to L7 read and accepted, including R-1 (LOW) and QE G2 under your delegation
- [ ] Before-merge conditions understood (QE file rides along, batch gate with the QE file, hosted CI with macOS)

Acceptance question:

"Olger, do you accept CAP-091 (init refuses a target folder it cannot search or read with one INIT_TARGET_NOT_EMPTY, exit 2, naming the system error and the folder, with no stack, no scandir text, no GIT_FAILED and nothing written) at candidate 58d2da61128770b990aa74afbf34495c604a136b on grugops/qe-CAP-091 (product head 9947459996f1e396efafdf688cec42600a0715a5 on grugops/ticket-to-pr-CAP-091), gate passed at the product head (9094/9094, 341 files, N=0; the QE file joins at the batch gate), on the evidence of scenarios U1 to U5, with limitations L1 to L7 (R-1 LOW and QE G2 under your delegation, R-2 and R-3 INFO, macOS UNKNOWN - verify; no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-091 accept – Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| Notes | Recorded by the Orchestrator from chat. Joins the next integration batch (cut from main after batch 48). |
