# UAT-CAP-090: a write that cannot list the book root or .capdesk leaves no lock behind, owner acceptance pack

- Ticket: CAP-090 (memory-bank/plans/tickets/CAP-090.md). 4 criteria. Size S, P3. Ready for UAT. It is the follow-up to CAP-087's Security risk R1.
- Candidate: `fac2c8d90a4d741ffec0fb13e0de55525640c27b` on `grugops/qe-CAP-090`. It holds the product head `a0e81a0ac7c3787f353fc93044250e4c97f2300e` on `grugops/ticket-to-pr-CAP-090`, which is one commit: `src/core/book/lock.ts` (+20 -3), `src/core/book/read.ts` (+34) and 1 new test file (7 tests). The QE commit on top adds 2 test files (40 tests) and nothing else. Both are cut from `main` `f77493e4`.
- Before-picture: today's local `main`, `0adb0956e7593171e3500b9cb4559fc8b1840d4e`. It holds later batches the candidate does not; of the files CAP-090 touches, only `writer.ts` differs, and not in the lock. Same `package-lock.json` as the candidate.
- Gate: **PASSED at the product head a0e81a0a** (gate-cap090, Orchestrator note 3aad6688): 9091/9091 tests in 341 files, N=0 skipped. The two QE files (40 tests) have not yet been in a full run (QE G4). That closes at the batch gate; see "Before merge".
- Accepting human: the owner, Olger Oeselg. No agent signs this pack.
- Written by the UAT Planner on 2026-12-14 (task `cap090-uat`, routing note 921d9cf4). The pack note carries the ref `UAT-CAP-090`.
- Rehearsal: the UAT Planner ran U1 to U5 twice on 2026-12-14, end to end and in order: once under `sh` (dash) and once under `bash`, on Linux as uid 1000 with Node v26.14.0. Both runs took the blocks out of this file as written, replacing only the checkout path. Every expected line below was seen in both. The rehearsal is not a sign-off.
- Time for you: about 3 minutes. The two builds take a few seconds each, because U1 reuses the installed dependencies of the QE worktree.

## Goal

Every capdesk write takes a lock file, `.capdesk/lock`, so two writes never run at once, and removes it when it ends. On today's `main`, when you have taken the read bit off the book folder (mode 0100) or off `.capdesk` (mode 0300), a write is refused, which is right, but it **leaves its lock behind**. The reason: to remove the lock, capdesk first reads it back to make sure it is its own, and that read needs to list the folders.

What that costs you today:

- The next write from a new command breaks the left-over lock and warns `LOCK_BROKEN`, although nothing went wrong but your own folder modes.
- A long-running capdesk process (none exists yet; the M2 monitor would be the first) would get `BOOK_LOCKED` on its own lock until you remove the file by hand.

Now, when that read fails for lack of a listing, capdesk reads its lock once more without listing the folders, and removes the lock only when it holds exactly its own bytes. The refusal itself is unchanged: same code, message, hint and exit. No new error code, command or stored format is added.

You are judging this: after a write refused for these folder modes, is the lock gone, does the next write run with no `LOCK_BROKEN`, and do the lock rules otherwise behave as before?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Architect line ADR-0004 step 6 (gf-arch55): the release re-reads its own lock with no listing, removes it only on exactly its own bytes, and reports nothing.
- [x] Tech Lead plan 03982ec2: mid, 0 E-lines.
- [x] Engineer `a0e81a0a` (notes f1a2d1d3, 467d10ec): 7 new tests, 3 red at base, all green at head; related test files pass unedited.
- [x] QE/E2E PASS_WITH_GAPS (notes cc370443, af668538, 412ac1d4): 40 QE tests at `fac2c8d9`; 12 of 16 hand mutants killed, the 4 survivors judged equivalent on Linux. G1, G2 and G4 accepted LOW, G3 INFO.
- [x] Security/NFR PASS_WITH_RISKS, no required fix (notes 6495bed4, 0f84b7a4). R-090-S1 and R-090-S3 accepted LOW, R-090-S2 and R-090-S4 INFO, by the Orchestrator under your delegation (note 921d9cf4).
- [x] Gate at the product head passed (above).
- [x] Trial merge onto `main` clean: `git merge-tree --write-tree main fac2c8d9` exits 0 (QE at fb2c1033; UAT Planner at 0adb0956).
- [ ] You run this as a normal user, **not as root**. Root ignores folder permissions, so every chmod step would give a wrong picture. U1 prints `not root`; if it does not, stop.
- [ ] You run it on Linux with Node 26.13.0 or later, git, a POSIX shell, `taskset` (U4 only), and the QE worktree `/tmp/capdesk-cap090-qe` still present (U1 borrows its `node_modules`). If the worktree is gone, see "Test users and data". Write your shell down in the sign-off (`ps -p $$ -o comm=`).

## Test users and data

No test user is needed: capdesk is single-user. All data is synthetic and lives in a fresh folder that `mktemp -d` makes (under `/tmp`), outside the repository and any real book. U5 deletes it. U1 builds two capdesk commands:

- `capdesk` is the candidate (`fac2c8d9`).
- `capdesk-main` is a build of today's `main` (`0adb0956`), used only to show you the before-picture.

Both are taken from your checkout with `git archive` and use the QE worktree's installed dependencies through a link. If `/tmp/capdesk-cap090-qe` is gone, replace U1's two `ln -s` lines with `(cd "$U/src" && npm ci)` and `ln -s "$U/src/node_modules" "$U/main/node_modules"` (the UAT-CAP-091 way; not rehearsed in this pack, and it adds about 5 minutes).

Books starting `b` are for `main`, books starting `c` for the candidate. Each is made by `init`. The write is `prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR`: it records one made-up exchange rate, which needs no instrument. Each step puts the folder modes back to 755 before it looks at the result.

U1 also sets one helper: `lock <book>...` prints, for each book, `lock left behind` or `no lock`.

## Pass rule

A step passes when you see every listed line. These are fails: a different exit code, error code or message; `lock left behind` for a candidate book (`c…`) after a refusal; a `LOCK_BROKEN` line for a candidate book where none is listed; or anything you would not want, even if it matches. Say which line, and why. The order of a `LOCK_BROKEN` line against the `ledger entry` lines can differ on another machine; that is not a fail.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too. Keep the same terminal: `U`, `PATH` and the helper are used throughout.

### U1 Setup: build the candidate and main (entry)

```sh
U=$(mktemp -d)
export U
[ "$(id -u)" != 0 ] && echo "not root"
mkdir -p "$U/src" "$U/main" "$U/bin"
cd <your capbook-ai-desk checkout>
git archive fac2c8d90a4d741ffec0fb13e0de55525640c27b | tar -x -C "$U/src"
git archive 0adb0956e7593171e3500b9cb4559fc8b1840d4e | tar -x -C "$U/main"
ln -s /tmp/capdesk-cap090-qe/node_modules "$U/src/node_modules"
ln -s /tmp/capdesk-cap090-qe/node_modules "$U/main/node_modules"
(cd "$U/src" && npm run build >/dev/null) && echo "candidate built"
(cd "$U/main" && npm run build >/dev/null) && echo "main built"
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/src" > "$U/bin/capdesk" && chmod +x "$U/bin/capdesk"
printf '#!/bin/sh\nexec node %s/dist/cli/index.js "$@"\n' "$U/main" > "$U/bin/capdesk-main" && chmod +x "$U/bin/capdesk-main"
export PATH="$U/bin:$PATH"
lock() { for b in "$@"; do if [ -e "$b/.capdesk/lock" ]; then echo "$b: lock left behind"; else echo "$b: no lock"; fi; done; }
cd "$U"
capdesk-main init --book b1 >/dev/null && capdesk init --book c1 >/dev/null && echo "books b1 and c1 made"
capdesk-main init --book b2 >/dev/null && capdesk init --book c2 >/dev/null && echo "books b2 and c2 made"
```

Expected:

```
not root
candidate built
main built
books b1 and c1 made
books b2 and c2 made
```

### U2 The book folder at 0100 (search, no read): refused, and no lock left (criterion 1; before and after)

```sh
chmod 0100 b1 c1
capdesk-main prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book b1 2> b1.txt; echo "exit $?"
capdesk prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book c1 2> c1.txt; echo "exit $?"
chmod 755 b1 c1
grep -H '^capdesk:' b1.txt c1.txt
lock b1 c1
git -C c1 status --porcelain | wc -l | tr -d ' '
capdesk-main prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book b1 2>&1
capdesk prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book c1 2>&1
lock b1 c1
```

Expected:

```
exit 2
exit 2
b1.txt:capdesk: CHAIN_BROKEN: the ledger cannot be read (EACCES) (file: .capdesk/ledger.jsonl)
b1.txt:capdesk: OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
c1.txt:capdesk: CHAIN_BROKEN: the ledger cannot be read (EACCES) (file: .capdesk/ledger.jsonl)
c1.txt:capdesk: OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
b1: lock left behind
c1: no lock
0
ledger entry: 2
file: prices/2026-12-01.yaml
capdesk: LOCK_BROKEN: removed a stale lock left by a process that is no longer running (file: .capdesk/lock)
ledger entry: 2
file: prices/2026-12-01.yaml
b1: no lock
c1: no lock
```

What to judge:

- **The refusal is unchanged:** both builds refuse with exit 2 and the same two lines, naming the system error `EACCES`. Nothing was written (`0` changed files in `c1`).
- **Before (main):** the refused write left `.capdesk/lock` behind in `b1`. The next write had to break it and warned `LOCK_BROKEN`.
- **After (candidate):** no lock in `c1` after the refusal, and the next write runs with no warning.

### U3 `.capdesk` at 0300 (write and search, no read): the same (criterion 1; before and after)

```sh
chmod 0300 b2/.capdesk c2/.capdesk
capdesk-main prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book b2 2> b2.txt; echo "exit $?"
capdesk prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book c2 2> c2.txt; echo "exit $?"
chmod 755 b2/.capdesk c2/.capdesk
grep -H '^capdesk:' b2.txt c2.txt
lock b2 c2
cp b2/.capdesk/lock stale-lock
capdesk-main prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book b2 2>&1
capdesk prices set USD/EUR 0.9 --date 2026-12-01 --currency EUR --book c2 2>&1
lock b2 c2
```

Expected:

```
exit 2
exit 2
b2.txt:capdesk: CHAIN_BROKEN: the ledger cannot be read (EACCES) (file: .capdesk/ledger.jsonl)
b2.txt:capdesk: OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
c2.txt:capdesk: CHAIN_BROKEN: the ledger cannot be read (EACCES) (file: .capdesk/ledger.jsonl)
c2.txt:capdesk: OUT_OF_BAND_PENDING: nothing was written: changes made outside capdesk are pending
b2: lock left behind
c2: no lock
ledger entry: 2
file: prices/2026-12-01.yaml
capdesk: LOCK_BROKEN: removed a stale lock left by a process that is no longer running (file: .capdesk/lock)
ledger entry: 2
file: prices/2026-12-01.yaml
b2: no lock
c2: no lock
```

What to judge: the same picture as U2 for the other mode. The block also keeps a copy of main's left-over lock as `stale-lock` for U4.

### U4 Control: the lock rules are unchanged, and the same-process case (criteria 2 and 3)

The first part puts main's left-over lock (a dead process) into `c2`, then a lock naming this terminal (a live process). The second part runs the engineer's 7 tests, which do what a command line cannot: a refused write and a second write **in the same process**.

```sh
cp stale-lock c2/.capdesk/lock
capdesk prices set USD/EUR 0.92 --date 2026-12-02 --currency EUR --book c2 2>&1
lock c2
sed "s/\"pid\":[0-9]*/\"pid\":$$/" stale-lock > c2/.capdesk/lock
capdesk prices set USD/EUR 0.93 --date 2026-12-03 --currency EUR --book c2; echo "exit $?"
lock c2
rm c2/.capdesk/lock
cd "$U/src" && taskset -c 0 timeout 300 node node_modules/vitest/vitest.mjs run test/core/book/cap090-release.test.ts --maxWorkers=1 --coverage.enabled=false 2>&1 | grep -E 'Test Files |Tests '
cd "$U"
```

Expected:

```
ledger entry: 3
file: prices/2026-12-02.yaml
capdesk: LOCK_BROKEN: removed a stale lock left by a process that is no longer running (file: .capdesk/lock)
c2: no lock
capdesk: BOOK_LOCKED: the book is locked by another capdesk process (file: .capdesk/lock)
  hint: wait for it to finish, then run the command again
exit 1
c2: lock left behind
 Test Files  1 passed (1)
      Tests  7 passed (7)
```

What to judge:

- A lock left by a dead process is still broken with `LOCK_BROKEN`, and the write goes ahead.
- A lock held by a live process is still `BOOK_LOCKED` (exit 1), and capdesk leaves that lock alone (`lock left behind` here is right: it is the other process's lock). The block then removes it by hand.
- The 7 tests pass. They cover: the two modes through a write in one process, with the second write in that same process succeeding without `LOCK_BROKEN` or `BOOK_LOCKED` (criterion 2); a full before/after snapshot of the book, `.git` included, where only the time stamp of `.capdesk` may differ (criterion 1); and at book mode 0300, a lock that is not ours, a lock swapped for a link, `.capdesk` swapped for a link, a directory and an oversized file, each kept, with link targets unchanged (criterion 3).

### U5 Clean up

```sh
chmod 755 b1 c1 b2/.capdesk c2/.capdesk
cd && rm -rf "$U" && [ ! -e "$U" ] && echo "cleaned up"
```

Expected:

```
cleaned up
```

## Criteria coverage

- Shown by a scenario: criterion 1 at book mode 0100 (U2) and `.capdesk` 0300 (U3): refused, the same codes on both builds, `EACCES` named, no `BOOK_LOCKED`, `LOCK_BROKEN` or `INTERNAL_ERROR`, no lock left, nothing written. Criterion 3's normal-mode rules: a stale lock is broken, a live one is `BOOK_LOCKED` (U4). NFR-10: 0 lock files after a refused write (U2, U3).
- Run by you in U4 as test evidence: criterion 2 (same process), criterion 1's full snapshot, and criterion 3's kept locks at 0300 (the engineer's 7 tests).
- On test evidence only: the QE's 40 tests (more near-miss lock bytes, a lock swapped for a link between the check and the open, a stale lock at 0300 that the lock-taking side still does not break, the 4097-byte bound); criterion 4 (the gate above, 9091/9091, N=0; no existing test edited, `git diff --diff-filter=MDR f77493e4 fac2c8d9 -- test` is empty; red-before-fix shown by the engineer). NFR-14 (only exactly our bytes are removed, no link followed) was probed by Security (0f84b7a4).

## Known limitations and out of scope (read before you answer)

None is a CAP-090 fail. The Orchestrator accepted R-090-S1 and R-090-S3 as LOW, and R-090-S2 and R-090-S4 as INFO, under your delegation (note 921d9cf4). QE G1, G2 and G4 were accepted LOW, and G3 is INFO. You may overrule any of them.

- **L1. R-090-S1, LOW, pre-existing, not widened.** Two known races also reach the new read: if another process swaps `.capdesk` for a link during a write's last moments, a file named `lock` in the link's target can be removed (ADR-0004's accepted residual, and CAP-064's R-064-1). Security measured the same outcome before and after the change. It needs a process that can rename things in your book folder while a write runs. Revisit when a long-running or unattended writer arrives, or if Node gains folder-relative open and unlink.
- **L2. R-090-S2, INFO.** If you take write permission off `.capdesk` (0500) **while** a write runs at book mode 0100, the release now tries to remove the lock and fails, and the write ends in `INTERNAL_ERROR` with Node's text and the full book path. Before, it ended quietly and left the lock. The normal-mode path does the same today. BA/PM adds it to CAP-079's test notes; no CAP-090 change.
- **L3. R-090-S3, LOW.** The new no-listing read (`readUnlistedFile`) is a public function inside the core. Its one user today is the lock release. A later user that read book files with it would skip a name check that matters on case-insensitive disks (macOS). BA/PM adds a watch row; any new user goes to Security/NFR.
- **L4. R-090-S4, INFO, and QE G1, G2 (LOW).** 4 of 16 hand mutants survive (M5, M6, M8, M15). QE and Security judged each equivalent on Linux: the outcome is the same, so no test can tell them apart without testing internals. One of them (M8) is still worth keeping as code: it stops a device file at the lock path from even being opened.
- **L5. QE G3, INFO.** The parent-swap race of L1 is not tested, by design (ADR-0004).
- **L6. QE G4, UNKNOWN - verify: macOS, coverage and the QE files in a full run.** Nothing has run on macOS. The hosted macOS CI run after your push checks the test files. The coverage figure of the code is not yet measured with the QE files, and the 2 QE files join their first full run at the batch gate. This pack has not been run in zsh or on macOS, and U4's `taskset` is Linux-only.
- **L7. Out of scope, unchanged:** `.capdesk` at 0100 (no search) still ends in `INTERNAL_ERROR` with Node's text and no lock left (CAP-079). The refusal code at these modes (`CHAIN_BROKEN`) and its hint, "restore .capdesk/ledger.jsonl from git", which does not fit a permissions fault, are CAP-079's question. The lock-taking side and how a stale or foreign lock is broken are unchanged on purpose.
- **L8. No E-lines.** No existing test is edited, and no docs change. There is nothing to sign besides your answer.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator merges only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **The QE files ride along:** merge `grugops/qe-CAP-090` (`fac2c8d9`). It contains the product commit `a0e81a0a`.
3. **Onto today's `main`:** `git merge-tree --write-tree main fac2c8d9` is clean (exit 0 at `0adb0956`, checked by the UAT Planner).
4. **Gate (QE G4):** the integration batch's full suite runs green with all three CAP-090 test files inside it, N=0, and records the coverage figure.
5. **Hosted CI**, macOS included (L6), is green on the pushed `main` before CAP-090 moves to Done. Then its two branches are deleted (your standing rule).

## Exit criteria

- U1 to U5 each pass, or you accept a named difference in your notes.
- You have read L1 to L8 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions. On "hold", CAP-090 stays in UAT, and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in the `mktemp -d` folder. U5 puts the modes back and deletes it. If you stop half-way, run U5 in the same terminal. No branch, board or real book is touched; the QE worktree is only read.
- If you hold, the candidate stays unmerged on its branches, and nothing needs reverting.
- After a merge, a rollback is a revert of the CAP-090 merge commit. A refused write at these modes then leaves its lock again, which the next command breaks with `LOCK_BROKEN`. No stored format changes, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 `not root`; both builds made; four books made
- [ ] U2 book at 0100: both builds refuse the same way; main leaves a lock and the next write warns `LOCK_BROKEN`; the candidate leaves no lock and the next write is clean
- [ ] U3 `.capdesk` at 0300: the same as U2
- [ ] U4 a dead process's lock is still broken with `LOCK_BROKEN`; a live process's lock is still `BOOK_LOCKED` and kept; the 7 tests pass
- [ ] U5 cleaned up
- [ ] Limitations L1 to L8 read and accepted, including R-090-S1 and R-090-S3 (LOW) and QE G1, G2 and G4 under your delegation
- [ ] Before-merge conditions understood (QE files ride along, batch gate with the QE files and coverage, hosted CI with macOS)

Acceptance question:

"Olger, do you accept CAP-090 (a write refused because the book folder is at 0100 or `.capdesk` is at 0300 now removes its own lock, so the next write runs with no LOCK_BROKEN, while the refusal and the lock rules are unchanged) at candidate fac2c8d90a4d741ffec0fb13e0de55525640c27b on grugops/qe-CAP-090 (product head a0e81a0ac7c3787f353fc93044250e4c97f2300e on grugops/ticket-to-pr-CAP-090), gate passed at the product head (9091/9091, 341 files, N=0; the QE files join at the batch gate), on the evidence of scenarios U1 to U5, with limitations L1 to L8 (R-090-S1 and R-090-S3 LOW and QE G1, G2 and G4 under your delegation, R-090-S2, R-090-S4 and G3 INFO, macOS UNKNOWN - verify; no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer | |
| Name | |
| Date | |
| Shell | |
| Notes | |
