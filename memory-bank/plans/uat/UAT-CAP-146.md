# UAT-CAP-146: init leaves no half-made book when a ref names a missing object, owner acceptance pack

- Ticket: CAP-146 (memory-bank/plans/tickets/CAP-146.md). 4 criteria. Size S, P1. Ready for UAT. It is the follow-up to CAP-060's G1/R1, the case you saw as U4 in UAT-CAP-060.
- Candidate: `1b91fcdae56f1d1dcac42e9e8159732cef9a9308` on `grugops/qe-CAP-146`. It holds the product head `e0bd4cbdff011c9bb91b56045be13ce2346de3ac` on `grugops/ticket-to-pr-CAP-146`, which is one commit: `hasHistory` in `src/core/book/git.ts` (+5 -2) and 1 new test file (6 tests). The QE commit on top adds 1 test file (4 tests) and nothing else. Base: local `main` `f77493e46718a66df9733a951be3dd4f2ac70add`.
- Gate: **PASSED at the candidate** (gate-cap146, Orchestrator note c628837d): 9094/9094 tests in 342 files, N=0 skipped, and lint, typecheck, skip-integrity, build, licences and `npm test` each exit 0. Coverage was 98.1/94.55/99.04/98.77.
- Accepting human: the owner, Olger Oeselg. No agent signs this pack.
- Written by the UAT Planner on 2026-12-14 (task `cap146-uat`, context `cap-146`, routing note c628837d). The pack note carries the ref `UAT-CAP-146`.
- Rehearsal: the UAT Planner ran U1 to U5 twice on 2026-12-14, end to end and in order: once under `sh` (dash) and once under `bash`, on Linux with Node v26.14.0, npm 11.21.3 and git 2.53.0. Each run used a fresh scratch folder outside the repository, including U1's `git archive`, `npm ci` and both builds. Both runs took the blocks out of this file as written, replacing only `U` and the checkout path. Every expected line below was seen in both. The rehearsal is not a sign-off.
- Time for you: about 15 minutes. Most of it is U1's `npm ci` and the two builds.

## Goal

`capdesk init` decides whether a folder's `.git` already holds your history. It asks git to list one ref. When a ref names an object that git does not have, git fails that call, and capdesk read the failure as "this is not a repository, so it has no history". Two bad outcomes followed:

1. **Your branch gets a commit you did not make (G1b).** Your branch is fine, but another ref that sorts first (here `refs/heads/a`) names a missing object. init made a whole book and committed `capdesk: init` on top of your commit, with exit 0 and no warning. It should have refused: init never builds a book on top of existing history.
2. **A half-made book (G1, CAP-060's R1).** Your branch itself names a missing object. init made every book file, then the first commit failed. That left a half-made book, and a second init said `BOOK_EXISTS`.

Now, if git accepts the `.git` as a repository but cannot list its refs, init judges it by HEAD. Both cases are refused with `INIT_TARGET_NOT_EMPTY` (exit 2) before any file is made. No new command, error code, message or stored format is added.

You are judging this: on a damaged `.git`, does init refuse, make nothing, and leave your branch and commits exactly as they were? And does a normal init still work?

## Entry criteria (all met on 2026-12-14 unless marked)

- [x] Tech Lead plan a92510d2: mid, 0 E-lines. Criteria 1 and 2 are pinned to `INIT_TARGET_NOT_EMPTY`, exit 2.
- [x] Engineer `e0bd4cbd` (notes fe69fe37, 453df515): 6 new tests, all red at base and green at head.
- [x] QE/E2E PASS (notes e2306bca, 293e0060, 64008924). QE added 4 tests at `1b91fcda`, 3 of them red at base. Measured on the files and reftable ref stores, loose and packed. QE's G1b repro (31d3c702) now refuses.
- [x] Security/NFR PASS_WITH_RISKS, no required fix (notes 7a745377, 59fccb5a). S-1 accepted LOW, and it became CAP-148 (BA/PM fc297c17).
- [x] Gate at the candidate passed (above).
- [ ] You have Node 26.13.0 or later, npm, git and a POSIX shell. Write your shell down in the sign-off (`ps -p $$ -o comm=`).

## Test users and data

No test user is needed: capdesk is single-user. All data is synthetic and lives in `~/capdesk-uat-146`, outside the repository and any real book. U1 builds two capdesk commands:

- `capdesk` is the candidate.
- `capdesk-main` is a build of today's `main` (`f77493e4`), used only to show you the before-picture. Both builds use the same dependencies.

The steps make small scratch git repositories. Each has one empty commit, "UAT CAP-146: your commit C", made with the throwaway identity `UAT <uat@example.invalid>` and a fixed date. A "missing object" is the made-up id `1111…` (40 ones), typed into a ref file by the step.

U1 also sets four helpers:

- `errs` prints a `--json` answer: `ok`, the counts, each error's code, message and hint, and the number of `entries`. Your folder shows as `$U`.
- `mkrepo <dir>` makes a repository with commit C on `main`.
- `snap <dir>` takes a checksum of `.git/HEAD` and every ref file. The steps compare it before and after init.
- `look <dir>` prints how many book files sit beside `.git` (0 is good after a refusal, 11 is a whole book), how many commits `main` has, and their subjects. A `main` that names a missing object shows `unreadable`.

## Pass rule

A step passes when you see every listed line. These are fails: a different exit code, error code or message; `book files beside .git` above 0 after a refusal; a commit count or subject that moves when it should not; `HEAD and refs unchanged` missing; or anything you would not want, even if it matches. Say which line, and why.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too. Keep the same terminal: `U` and the helpers are used throughout.

### U1 Setup: build the candidate and main (entry)

```sh
U=~/capdesk-uat-146
export U
mkdir -p "$U/src" "$U/main" "$U/bin" "$U/in"
cd <your capbook-ai-desk checkout>
git archive 1b91fcdae56f1d1dcac42e9e8159732cef9a9308 | tar -x -C "$U/src"
git archive f77493e46718a66df9733a951be3dd4f2ac70add | tar -x -C "$U/main"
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
console.log("ok: " + j.ok + ", errors: " + j.errors.length + ", warnings: " + j.warnings.length);
for (const e of j.errors) console.log("  " + e.code + ": " + String(e.message).split(process.env.U).join("$U"));
for (const e of j.errors) if (e.hint) console.log("  hint: " + e.hint);
if (j.data && j.data.entries) console.log("  entries: " + j.data.entries.length);'; }
mkrepo() { mkdir "$1" && git -C "$1" init -q -b main && GIT_AUTHOR_DATE=2026-12-01T12:00:00Z GIT_COMMITTER_DATE=2026-12-01T12:00:00Z git -C "$1" -c user.name=UAT -c user.email=uat@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q --allow-empty -m "UAT CAP-146: your commit C"; }
snap() { (cd "$1/.git" && cat HEAD $(find refs -type f | sort) $(ls packed-refs 2>/dev/null)) | cksum; }
look() { echo "book files beside .git: $(ls -A "$1" | grep -vc '^\.git$')"; echo "commits on main: $(git -C "$1" rev-list --count main 2>/dev/null || echo unreadable)"; git -C "$1" log --format='  %s' main 2>/dev/null; }
cd "$U/in"
```

Expected: `npm ci` and both builds end without an error (`npm ci` may warn that `esbuild` has an install script that was not run; that is fine). Then:

```
…/capdesk-uat-146/bin/capdesk
…/capdesk-uat-146/bin/capdesk-main
same dependencies
```

### U2 A damaged sibling ref no longer hides your history (criterion 3, G1b; before and after)

Two identical repositories: your commit C on `main`, plus `refs/heads/a` naming a missing object. `main`'s build runs on the first, the candidate on the second.

```sh
mkrepo before-g1b && printf '1111111111111111111111111111111111111111\n' > before-g1b/.git/refs/heads/a
mkrepo g1b && printf '1111111111111111111111111111111111111111\n' > g1b/.git/refs/heads/a
capdesk-main init --json --book before-g1b > b2.json; echo "exit $?"
errs < b2.json
look before-g1b
S2=$(snap g1b)
capdesk init --json --book g1b > c2.json; echo "exit $?"
errs < c2.json
look g1b
[ "$S2" = "$(snap g1b)" ] && echo "HEAD and refs unchanged"
grep -c 1111111111 c2.json
```

Expected:

```
exit 0
ok: true, errors: 0, warnings: 0
book files beside .git: 11
commits on main: 2
  capdesk: init
  UAT CAP-146: your commit C
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/g1b is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
  entries: 0
book files beside .git: 0
commits on main: 1
  UAT CAP-146: your commit C
HEAD and refs unchanged
0
```

What to judge:

- **Before (main):** init said `ok: true`, built a book, and put a `capdesk: init` commit on your branch, on top of your commit. Nothing warned you.
- **After (candidate):** refused with exit 2. No book file was made, `main` still has only your commit, HEAD and every ref are byte for byte as before, and the answer holds no byte of the missing id (`0`).

### U3 Your branch names a missing object: refused, not half-made (criterion 1, CAP-060 R1; before and after)

Commit C is made, then `main`'s ref file is overwritten with the missing id, as a damaged object store would leave it.

```sh
mkrepo before-c1 && mkrepo c1
C=$(git -C c1 rev-parse HEAD); echo "$C"
printf '1111111111111111111111111111111111111111\n' > before-c1/.git/refs/heads/main
printf '1111111111111111111111111111111111111111\n' > c1/.git/refs/heads/main
capdesk-main init --json --book before-c1 > b3.json; echo "exit $?"
errs < b3.json
look before-c1
capdesk-main init --json --book before-c1 > b3b.json; echo "exit $?"
errs < b3b.json
S3=$(snap c1)
capdesk init --json --book c1 > c3.json; echo "exit $?"
errs < c3.json
look c1
[ "$S3" = "$(snap c1)" ] && echo "HEAD and refs unchanged"
grep -c 1111111111 c3.json
git -C c1 cat-file -e "$C" && echo "commit C still there"
echo "$C" > c1/.git/refs/heads/main
capdesk init --json --book c1 > c3b.json; echo "exit $?"
errs < c3b.json
look c1
```

Expected (the first line is C's id; it is this value when your git makes sha1 repositories, the default):

```
cc5156fb56d95bb3f1291dfbcae7a3dbfe2353be
exit 1
ok: false, errors: 1, warnings: 0
  GIT_FAILED: git could not commit the change
  hint: files and ledger are consistent; the next successful write commits them
book files beside .git: 11
commits on main: unreadable
exit 2
ok: false, errors: 1, warnings: 0
  BOOK_EXISTS: a book already exists in $U/in/before-c1
  hint: pass --book <dir> with an empty directory
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/c1 is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
  entries: 0
book files beside .git: 0
commits on main: unreadable
HEAD and refs unchanged
0
commit C still there
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/c1 is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
  entries: 0
book files beside .git: 0
commits on main: 1
  UAT CAP-146: your commit C
```

What to judge:

- **Before (main):** a half-made book (11 files) and a failed commit, and the second init said `BOOK_EXISTS`. That is what U4 of UAT-CAP-060 showed you.
- **After (candidate):** refused, nothing made, HEAD and refs unchanged, and C is still in the object store. Once you write C's id back (your repair), init refuses again with `INIT_TARGET_NOT_EMPTY`, the normal answer for a repository with history, and not `BOOK_EXISTS`.

### U4 The same with no commit, then the repair gives a whole book (criterion 2)

```sh
mkdir c2 && git -C c2 init -q -b main
printf '1111111111111111111111111111111111111111\n' > c2/.git/refs/heads/main
S4=$(snap c2)
capdesk init --json --book c2 > c4.json; echo "exit $?"
errs < c4.json
look c2
[ "$S4" = "$(snap c2)" ] && echo "HEAD and refs unchanged"
rm c2/.git/refs/heads/main
capdesk init --book c2; echo "exit $?"
look c2
git -C c2 status --porcelain | wc -l | tr -d ' '
```

Expected:

```
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/c2 is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
  entries: 0
book files beside .git: 0
commits on main: unreadable
HEAD and refs unchanged
initialised a book in …/capdesk-uat-146/in/c2
exit 0
book files beside .git: 11
commits on main: 1
  capdesk: init
0
```

What to judge: this is exactly the shape of UAT-CAP-060's U4, which `main` half-makes (exit 1, 11 files, then `BOOK_EXISTS`). Now it is refused with nothing made. After you delete the broken ref file, init makes a whole book with 1 commit and nothing left over (`0` changed files). The message says the repository "already has commits", which is not literally true here (L3).

### U5 Control: a normal init still works, and normal history is still refused (criterion 4)

```sh
mkdir empty && capdesk init --book empty; echo "exit $?"
look empty
mkdir emptygit && git -C emptygit init -q -b main && capdesk init --book emptygit; echo "exit $?"
look emptygit
mkrepo hist
capdesk-main init --json --book hist > b5.json; echo "exit $?"
errs < b5.json
capdesk init --json --book hist > c5.json; echo "exit $?"
errs < c5.json
look hist
```

Expected:

```
initialised a book in …/capdesk-uat-146/in/empty
exit 0
book files beside .git: 11
commits on main: 1
  capdesk: init
initialised a book in …/capdesk-uat-146/in/emptygit
exit 0
book files beside .git: 11
commits on main: 1
  capdesk: init
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/hist is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
  entries: 0
exit 2
ok: false, errors: 1, warnings: 0
  INIT_TARGET_NOT_EMPTY: $U/in/hist is not empty: the git repository already has commits
  hint: run init in an empty directory or one holding only an empty git repository
  entries: 0
book files beside .git: 0
commits on main: 1
  UAT CAP-146: your commit C
```

What to judge: init in an empty folder, or in an empty git repository, makes a whole book with 1 commit. A healthy repository with your commit is refused the same way by `main` and by the candidate. Nothing changed for the normal paths.

## Criteria coverage

- Shown by a scenario: criterion 3 (U2), criterion 1 with the repair re-run (U3), criterion 2 with the repair (U4), and the normal-path part of criterion 4 (U5). NFR-10: a refused init leaves 0 book files (U2 to U4).
- On test evidence: criterion 4 in full (the gate above, 9094/9094, N=0; no existing test edited). The packed-refs, reftable and really-lost-object variants were measured by QE (293e0060). The promisor partial clone was measured by Security (59fccb5a, S5).

## Known limitations and out of scope (read before you answer)

None is a CAP-146 fail. S-1 was accepted LOW under your delegation (Security 7a745377). You may overrule.

- **L1. S-1, LOW, pre-existing (the same on `main`), not a regression.** HEAD's branch has no commit yet, a ref that sorts first names a missing object, and your history sits on another branch. init still makes a whole book there, as a new root commit on the empty branch, with exit 0. No commit or file of yours is changed: your other branches stay untouched. It needs three unlikely conditions together. Fix: **CAP-148** (Backlog, P2, S, on the M0 exit path; it waits for this ticket's merge).
- **L2. Out of scope by design, for now:** an unborn HEAD whose only ref is a damaged sibling still gets a whole book (exit 0). QE pins this so it cannot change by accident. BA/PM ruled that CAP-148 will refuse it too and invert that pin (fc297c17).
- **L3. Wording.** In U4 there is no commit, but the message says the repository "already has commits". BA/PM accepted this; the hint names the remedy. No message changes in this ticket.
- **L4. Merge order (Security G-6, INFO).** On its own, CAP-146 does not fix a ref or HEAD holding text such as `garbage`. Those are CAP-060's cases (UAT-CAP-060 U2 and U3). CAP-060's init class is fully closed only when CAP-060 and CAP-146 are both on `main`. See "Before merge".
- **L5. UNKNOWN - verify:** macOS git on these fixtures (the hosted macOS CI run on merge checks it), and whether git lazily fetches a promised missing tip (INFO, pre-existing). This pack has not been run in zsh or on macOS. Reftable was measured by QE on Linux.
- **L6. No E-lines, no docs change.** The plan and both test notes declare 0 edits to existing tests, and `git diff --diff-filter=MDR f77493e4 1b91fcda -- test` is empty. There is nothing to sign besides your answer.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator merges only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **The QE file rides along:** merge `grugops/qe-CAP-146` (`1b91fcda`). It contains the product commit `e0bd4cbd`.
3. **Merge order relative to CAP-060.** CAP-060 is accepted and sits in integration batch 47 (`grugops/integration-batch-47` at `eb430dec`), which is not yet on `main`. Either order is textually clean:
   - Onto batch 47: the UAT Planner did a trial `git merge --no-commit --no-ff 1b91fcda` on a throwaway detached worktree at `eb430dec` (2026-12-14). It was **clean**: 0 conflicts, `src/core/book/git.ts` auto-merged, and 2 test files were added. The merged `hasHistory` is the candidate's. On that merged tree, these files each passed alone on one core: cap146-init-ref 6/6, cap146-qe-init-ref 4/4, cap060-init-head 2/2 and cap060-qe-init 4/4. The merge was aborted and the worktree removed. Batch 47 is untouched.
   - Onto `main` `f77493e4`: the candidate is cut from it, so the merge is trivially clean.
   - Recommended: merge CAP-146 after batch 47 lands, in a batch cut from that `main`, so batch 47's passed gate stays valid. Adding it to batch 47 now means re-running that batch's gate. Either way, L4 closes only when both are on `main`. The Orchestrator decides.
4. **Gate:** the integration batch's full suite runs green with both CAP-146 test files inside it, N=0.
5. **Hosted CI**, macOS included (L5), is green on the pushed `main` before CAP-146 moves to Done. Then its two branches are deleted (your standing rule). CAP-148 then becomes Ready.

## Exit criteria

- U1 to U5 each pass, or you accept a named difference in your notes.
- You have read L1 to L6 and the before-merge list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions. On "hold", CAP-146 stays in UAT, and the step you name goes back to the role that owns it.

## Rollback

- UAT: everything runs in `~/capdesk-uat-146`. Undo it all with `rm -rf ~/capdesk-uat-146`. No branch, board or real book is touched.
- If you hold, the candidate stays unmerged on its branches, and nothing needs reverting.
- After a merge, a rollback is a revert of the CAP-146 merge commit. `hasHistory` goes back to reading a failed ref listing as "no repository". No stored format changes, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 both builds made; `same dependencies`
- [ ] U2 main commits a book on your branch (2 commits); the candidate refuses with exit 2: 0 book files, 1 commit, HEAD and refs unchanged
- [ ] U3 main half-makes a book, then says `BOOK_EXISTS`; the candidate refuses with nothing made, keeps C, and refuses again after the repair
- [ ] U4 no commit: refused with nothing made; after the ref file is deleted, a whole book with 1 commit
- [ ] U5 a normal init works (twice), and normal history is refused the same by both builds
- [ ] Limitations L1 to L6 read and accepted, including S-1 (LOW, CAP-148) under your delegation
- [ ] Before-merge conditions understood (QE file rides along, after batch 47, batch gate, hosted CI with macOS)

Acceptance question:

"Olger, do you accept CAP-146 (init judges a repository whose refs git cannot list by HEAD, so a ref naming a missing object is refused with INIT_TARGET_NOT_EMPTY, exit 2, with no book file made and nothing committed on your branch) at candidate 1b91fcdae56f1d1dcac42e9e8159732cef9a9308 on grugops/qe-CAP-146 (product head e0bd4cbdff011c9bb91b56045be13ce2346de3ac on grugops/ticket-to-pr-CAP-146), gate passed at the candidate (9094/9094, 342 files, N=0), on the evidence of scenarios U1 to U5, with limitations L1 to L6 (S-1 LOW under your delegation, carried by CAP-148; no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-146 accept – Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-14 |
| Shell | not stated |
| Notes | Recorded by the Orchestrator from chat. Joins integration batch 48, cut from main after batch 47 (which holds CAP-060) lands. |
