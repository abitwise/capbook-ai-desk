---
id: 20261218T131632Z-tech-lead-decision-d969c9bd
kind: decision
by: tech-lead
at: 2026-12-18T13:16:32.228Z
verified_by: 
confidence: medium
refs:
  - CAP-148
  - EPIC-001
  - FEAT-001
  - CAP-146
  - ADR-0026
  - ADR-0035
  - NFR-10
  - NFR-14
  - E-148-1
  - 20261218T131235Z-ba-pm-decision-a0732b8d
  - 20261214T092846Z-security-nfr-decision-7a745377
  - 20261214T092843Z-security-nfr-observation-59fccb5a
  - 20261214T092322Z-qe-e2e-decision-e2306bca
  - 20261214T092924Z-orchestrator-decision-648f7e26
  - 20261214T093202Z-ba-pm-decision-fc297c17
  - 20261215T151830Z-orchestrator-decision-2e23f8ee
supersedes: 
seal: sha256:0a152dad4ce37712c67fc786744d18012ec9d88f5bdd697e3fd50278674d9bef
---

# CAP-148 Tech Lead plan (cap148-tl), 2026-12-18

Read at `main` 0bf5db89 (branch `grugops/planning`, same code). On top of BA/PM a0732b8d (DoR PASS, `hasHistory` unchanged since CAP-146), Security 7a745377 / 59fccb5a (S-1, fix direction `for-each-ref --format=%(refname)`), QE e2306bca (pin and mutant M4), Orchestrator 648f7e26, BA/PM fc297c17 (the out-of-scope ruling), and my CAP-146 plan a92510d2. No Architect note is needed: ADR-0026 gf-arch21 line 401 says history is "`git for-each-ref` lists at least one ref, or HEAD resolves". With `--format=%(refname)` git lists the damaged ref by name, so the rule is met as written. No structural decision is made here.

## Measured (raw git 2.53.0, Linux, scratch repositories, this task, read-only probe)

| shape | `for-each-ref --count=1` | `... --format=%(refname)` | `rev-parse --verify -q HEAD` |
|---|---|---|---|
| S-1 loose (unborn main, `a` lost object, `b` = C) | 128, no output | 0, `refs/heads/a` | 1 |
| S-1 with `a` in a hand-written `packed-refs` | not run | 0, `refs/heads/a`; `rev-list --count b` = 1 | not run |
| out-of-scope (unborn main, only `a`, lost object) | 128 | 0, `refs/heads/a` | 1 |
| same, hand-written 40-hex id | 128 | 0, `refs/heads/a` | 1 |
| empty repository | 0, empty | 0, empty | 1 |
| only ref file holds `garbage` | 0, empty | 0, empty | 1 |
| empty `.git` directory | not run | 128 | not run |
| `.git` file of garbage | not run | 128 | not run |
| reftable, S-1 and out-of-scope | 128 | 0, `refs/heads/a` | 1 |

`git pack-refs --all` refuses to pack a ref whose object is missing ("does not point to a valid object") and leaves it loose. So the packed variant must write `packed-refs` by hand, as `cap146-init-ref.test.ts` lines 93 to 140 do. `git update-ref -d refs/heads/a` deletes the damaged ref with exit 0 (the criterion 2 remedy).

## Dev tasks

T1. `src/core/book/git.ts`, `hasHistory` (lines 101 to 110). Add `--format=%(refname)` to the `for-each-ref --count=1` call. Keep the catch: it still returns false only when `rev-parse --git-dir` fails, then falls through to the HEAD check. Keep the HEAD check. Update only the two comments the change makes stale: the doc comment's last sentence and the CAP-146 catch comment ("for-each-ref also fails on a repository when a ref names a missing object" is no longer true of this form). No other src change. No new error code, message, hint or doc line.

T2. New `test/cli/cap148-init-ref.test.ts` (in-process `run()`, raw git through the `test/helpers/book.js` `git` helper, the cap146-init-ref and cap146-qe-init-ref shapes):
- c1a (criterion 1, loose). Given `git init`, HEAD `refs/heads/main`, 1 empty commit C, `git branch b`, `git update-ref -d refs/heads/main`, `refs/heads/a` written by hand with a 40-hex id no store holds. When `init --book <dir> --json`. Then: exit 2; `errors` codes exactly `["INIT_TARGET_NOT_EMPTY"]`; message exactly `<dir> is not empty: the git repository already has commits`; hint exactly the CAP-146 HINT; `data.entries` `[]`; stdout+stderr hold neither the missing id nor C's id; no CAP-007 criterion 1 book path exists; `.git/HEAD`, `refs/heads/a`, `refs/heads/b` byte-identical to before; `refs/heads/main` absent; `git rev-list --count b` is `1`.
- c1b (criterion 1, packed). Same, with `refs/heads/a` only in a hand-written `packed-refs`; `packed-refs` byte-identical too.
- c1c (criterion 1, really lost). Same as c1a, with `a` made by `commit-tree` + `update-ref` and its loose object deleted (cap146-qe `loseObjectAt`).
- c2 (criterion 2, hand-written id). Given an unborn main whose only ref is `refs/heads/a` holding the missing id. Then exit 2 as c1a; no book file; `.git/HEAD` and `refs/heads/a` byte-identical. And when `git update-ref -d refs/heads/a` and init runs again, then exit 0, `errors` `[]`, every book path exists, `commitCount` 1, `git status --porcelain` empty.
- c3 (criterion 3, `hasHistory` unit, in the same file as cap146-init-ref does): true for the c1a, c1b, c1c and c2 repositories; false for an empty repository, `tempDir()` with no `.git`, an empty `.git` directory, a `.git` file holding `garbage\n`, and a repository whose only ref file holds `garbage\n`.
- Red at base: c1a, c1b, c1c, c2 and c3's true cases fail at base (Security measured exit 0 and a root commit). Show it in a throwaway `git worktree add` at the base, or with `git show main:src/core/book/git.ts > src/core/book/git.ts` and `git checkout HEAD -- src/core/book/git.ts` after. Never `git stash`.
- CAP-112 timeout rule: no declared timeout unless a case measures 2500 ms or more.

T3. E-148-1 (the only existing-test edit), `test/cli/cap146-qe-init-ref.test.ts`:
- The describe at line 118 and the `it` at line 119 change to criterion 2 on the really-lost form. Keep `repo(false)` and `loseObjectAt(dir, "refs/heads/a")`. Then assert exit 2, exactly `["INIT_TARGET_NOT_EMPTY"]` with the fixed message, `data.entries` `[]`, the lost id absent from stdout+stderr, no book path, and `refStore(dir)` equal to before (HEAD and `refs/heads/a` byte-identical). Then `git update-ref -d refs/heads/a`, init again: exit 0, `errors` `[]`, every book path, `commitCount` 1, `status --porcelain` empty.
- The describe and `it` titles change to say the case is refused (CAP-148). Header comment lines 4 to 7 (the pin sentence) change to match. The `it.each` at line 76 and the helpers are not edited.
- Loosens nothing: every check the pin had is kept or made stricter. Exit 0 becomes exit 2 with an exact code and message. The book, commit-count and clean-status checks move to after the remedy. The sibling byte check moves to the refusal, where it covers HEAD too. The new behaviour is the one BA/PM ruled (fc297c17), and the ticket names this edit in criterion 2. So under owner decision 2e23f8ee QE/E2E approves it in a note, and the acceptance list names it. If QE reads the inversion as removing an assertion, it goes to the owner instead.

T4. Single-file runs of the touched files under `taskset -c 0` (all light), then the T1 gate.

## Scores (complexity rubric)

- F1 = 1: 3 files (`src/core/book/git.ts`; new `test/cli/cap148-init-ref.test.ts`; `test/cli/cap146-qe-init-ref.test.ts`, E-148-1).
- F2 = 0: exact edit (one flag), measured truth table above, every case named.
- F3 = 2: security (S-1, a fail-open root commit beside the owner's history, gf-arch21; NFR-14 no echo), test integrity (inverts QE's CAP-146 pin), data writes and public interface (init exit 0 to 2 on two shapes).
- F4 = 0: precedent `test/cli/cap146-init-ref.test.ts` and `cap146-qe-init-ref.test.ts`, and the same function's CAP-146 change.
- F5 = 1: new CLI-layer tests through `run()`, with `hasHistory` unit asserts in the same file. Raw-git fixtures as in CAP-146, no new fixture builder.
- F6 = 0: one caller, `src/core/book/init.ts:172`. No signature change.

Sum 4. Rule 5 (4 to 7 is mid) and rule 7 (F3 = 2 is at least mid) fired. **Level mid, adapter `grugops-software-engineer-mid`.** Size S confirmed. No split. **Go.**

## Mutants the new tests must kill

- M-148-1, the change undone (plain `--count=1`): c1a, c1b, c1c, c2, c3 true cases.
- M-148-2, a format that reads the object (for example `%(objecttype)`): the same cases.
- M-148-3, the catch returns true without the `rev-parse --git-dir` check: c3 false cases (no `.git`, empty `.git` directory, garbage `.git` file).
- M-148-4, success counts as history without the non-empty check: c3 empty repository and garbage-ref cases (and git.test.ts:246).
- M-148-5, the HEAD fallback removed: already killed by writer-qe2 "a detached HEAD with no ref left is history".
- QE's CAP-146 M4 ("every failed for-each-ref on a repository is history") becomes equivalent on every shape measured here, because the new form fails on no repository found. QE records it as equivalent unless it finds a repository where `--format=%(refname)` fails.

## Lazy fetch (ticket out of scope, said as asked)

The change removes the default format, which reads `%(objecttype)` and so the object. `%(refname)` reads no object, so this call should no longer read a promised tip. Not measured: `UNKNOWN - verify`. Security may confirm it on its promisor fixture in the review pass.

## Regression bar (criterion 4, unedited)

writer-qe2 (CAP-007 criterion 15: orphan HEAD, detached HEAD with no ref, tag to a blob), init.test.ts, init-escape.test.ts, git.test.ts (incl. line 246), cap060-qe-init.test.ts and the other CAP-060 init files, cap146-init-ref.test.ts, and cap146-qe-init-ref's `it.each` (line 76). I read them and did not run them. Each shape either lists a ref (refused before and after) or lists none (unchanged). If any of them fails, stop: it is a new E-line for the owner, not an edit.

## Heavy files and T1

- No heavy file is edited or added. Both new and edited test files are light.
- Selector, simulated with `closure()` from `scripts/gate-tier.mjs` at HEAD: `src/core/book/git.ts` is in the import closure of `parse-work-p4b-children.test.ts` only. So the T1 should exclude 4 gated files (p4b-2, p4b, calibration, p4b-qe) and run p4b-children. The gate uses whatever the selector prints at the time.
- T1 estimate, `UNKNOWN - verify` until run: batch-52 T2 2172 s (413 files, cold) minus the 4 excluded files (226.8 + 165.3 + 25.1 + 97.7 = 514.9 s) is about 1660 s cold, or about 1450 to 1550 s with a warm cache. The new file adds seconds. That is over the 1200 s per-ticket budget, from suite growth, not from this ticket. It is recorded against 1200 s, not failed (CAP-154 PR-3, CAP-166 precedent). Kill bound 5400 s, suite lock held.

## Collisions

- CAP-152 (In Development, heap test files): no shared file. Shares the suite lock only.
- CAP-160 (In Review, `scripts/gate-tier.mjs` and fixture-cache tests): no shared file. If it lands first, the selector's output may differ. Run the selector at gate time, never this estimate.
- CAP-166 (In Review, pack engine, `codes.ts` pin 82 to 83): no shared file. CAP-148 adds no error code, so it does not touch the `codes.ts` pin.
- Backlog only, not in flight: CAP-061 threads a git environment through `hasHistory` (textual conflict at that line later), and CAP-147 edits `commitBook` in the same file. Whichever lands second rebases.

## Dropped

A new error code or message (the ticket rules it out). An Architect ruling. Reading other refs' objects to tell S-1 from the out-of-scope shape. Removing the catch or the HEAD fallback. A raw-git precondition assert in each test. A `garbage`-ref behaviour change. Docs. Editing the stale QE-gap-7 comment in `init.ts:170-171` (flagged, not touched). A promisor fixture in the tests.

## Floor

On refusal: 0 book files, `.git/HEAD`, every ref file and `packed-refs` byte-identical, no commit. No ref byte, object id or git output in any message or hint. Not-a-repository results stay false. The empty repository and the empty `.git` directory still get a whole book with exit 0. No skip. No edit to an existing test other than E-148-1.

## Review

Security/NFR: yes, a short pass. Security owns S-1 (7a745377, deadline before the M0 release). Local runs: the light single-file runs, then 1 T1 in the suite lock. Base red runs only on the new file, single-file, light.
