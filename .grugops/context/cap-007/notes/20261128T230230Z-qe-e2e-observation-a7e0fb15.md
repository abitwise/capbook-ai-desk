---
id: 20261128T230230Z-qe-e2e-observation-a7e0fb15
kind: observation
by: qe-e2e
at: 2026-11-28T23:02:30.117Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - NFR-03
  - ADR-0004
  - ADR-0026
  - test/core/book/writer-qe2.test.ts
  - src/core/book/paths.ts
  - src/core/book/git.ts
  - src/core/book/init.ts
  - src/core/book/lock.ts
  - src/core/book/writer.ts
  - grugops/ticket-to-pr-CAP-007
supersedes: 
seal: sha256:670635d7a85408bb99ff63ecf5e626e950ead65830e4a4ffa88fbfccf949064f
---

QE/E2E re-review verdict for CAP-007 (subtask cap-007-qe2, Workflow 04 step 12, Workflow 05): PASS. The 9 gaps routed into this fix round are closed, and each is guarded by a test that fails without its fix. Every criterion 1-20 has a test. Four new non-blocking gaps and one measurement for a routed gap follow.

Reviewed branch grugops/ticket-to-pr-CAP-007: engineer head 790cf24, plus my test commit 6bab330 on top (final head 6bab330), in an isolated worktree. Read:
- ticket CAP-007 (criteria 1-20, gf-plan13);
- my earlier verdict 20261128T221424Z-qe-e2e-observation-1490b1b5;
- the Tech Lead re-plan 20261128T222004Z-tech-lead-decision-82060276 and its confirmation 20261128T223132Z-tech-lead-decision-aa75e1c6;
- the gf-arch21 rulings 20261128T223038Z-architect-design-decision-370f4e0e and the criteria text 20261128T223043Z-architect-design-decision-c431ca78;
- the engineer's fix note 20261128T224521Z-software-engineer-observation-7b088c3f;
- the Orchestrator re-check 20261128T224656Z-orchestrator-observation-4425dc9a.
Nothing pushed or merged. src/, the board and the ticket were not edited. The QE files from the first round are byte-unchanged: `git diff --stat 5941e89` on writer-qe.test.ts and writer-qe-gaps.test.ts is empty.

## Commit added (tests only)
6bab330 test(core): adds test/core/book/writer-qe2.test.ts with 20 tests, all green.
- Criterion 1: fills the unasserted parts. strategy.md, policy.yaml and .capdesk/install.json are absent. instruments.yaml and unknowns.yaml parse to []. state.yaml parses to exactly {policy: null, positions: null}. The 7 directories exist and are empty. The genesis entry lists exactly the 6 files, each with the sha256 of its bytes on disk. HEAD's tree is exactly those 6 files plus the ledger.
- Criterion 15:
  - Orphan HEAD: exactly 1 error, entries [], symbolic-ref HEAD still refs/heads/fresh, refs unchanged.
  - New: a detached HEAD with no ref left counts as history, refused with HEAD unchanged.
  - New: a tag-only repository (a ref and no commit) counts as history, refused.
- Criterion 16, both halves exactly:
  - A missing parent plus a missing target: both directories are made and the whole criterion-1 check passes.
  - A binary regular file as target: exactly 1 error naming the path, entries [], bytes identical.
- Criterion 17 through the CLI:
  - An existing book with --dispatch spawn gives DISPATCH_SETTING_INVALID, and the snapshot is unchanged.
  - An empty directory with --profile readonly --dispatch spawn gives PROFILE_DENIED, and the directory stays empty.
- Path rules a-c, break attempts, all refused with the book unchanged:
  - `.git` in mixed case at depth: SUB/.Git/HOOKS/pre-commit, a/b/c/.gIT, deep/.GIT/objects/x.
  - Reserved paths in mixed case: .CAPDESK/Lock.Break, .Capdesk/SCRATCH/x, .CapDesk/Ledger.JSONL, and .capdesk/scratch/deeper/x.
  - KELVIN SIGN (U+212A) in place of the k of .capdesk, which lower-cases to `k`.
  - A symlink at the deepest existing ancestor with missing segments after it (in/new/deeper/x).
  - A relative symlink g -> .git, both a delete and a write through it, with .git/config byte-identical.
  - A symlinked .capdesk/scratch.
  - Look-alike names stay allowed (no false refusal): .gitkeep, a/.git-x/y, a/x.git, .capdesk/lock.breaker, .capdesk/scratchpad/x.
- Tooling note: every non-ASCII character in the tests is built with String.fromCodePoint, never typed as a backslash-u escape. This note writes code points as U+XXXX for the same reason.

## Gaps 1, 2, 3, 4a, 4b, 5, 6, 7, 10: closed, each guarded by a failing test
Method: hand mutations in a scratch copy of the tree (scratchpad folder mut; the worktree's src was never touched). Each mutation was applied, the named test files run, and the file restored. Lock mutations rebuilt dist/ in the copy, because the race tests load the built writer from dist/. Failures per mutation:
- Gap 1:
  - Unsplit (one path list for add and commit): 4 failed, including the QE red test "criterion 7 (a delete)".
  - Commit set unfiltered: 2 failed.
  - Stage set unfiltered: 3 failed.
- Gap 2:
  - Symlink rule and ENOTDIR check both removed: 12 failed, including both QE red tests (g -> .git, c -> .capdesk), criterion 8 and criterion 18 in/x.
  - Symlink rule alone removed: 3 failed (paths.test.ts). A symlink in a non-final segment is still refused, by the lstat "parent is not a directory" check. So rule b has two independent guards; good.
- Gap 3:
  - Byte re-check under the guard removed: 2 failed (the QE 12-process race and the F3 2-process 30-round race).
  - Guard removed: 3 failed.
- Gap 4a:
  - `.git` checked in the first segment only: 4 failed, plus 3 in writer-qe2.
  - Case-sensitive `.git`: 4 failed.
- Gap 4b: `add` without -f: 2 failed (criterion 18 exclude, in git.test.ts and writer.test.ts).
- Gap 5:
  - No ENOTDIR check: 2 failed.
  - No EISDIR check: 2 failed.
  - No parent/child check: 1 failed.
  - No removal of a leftover temp file: 1 failed.
- Gap 6:
  - gitInit skips repositories whose .git merely exists: 4 failed.
  - git prepared after .capdesk/ is made: 1 failed.
- Gap 7:
  - History check dropped: 3 failed.
  - HEAD check dropped: 0 failed in the engineer's tests, 1 failed in writer-qe2 (the detached-HEAD test). Before 6bab330 this half of the rule was unguarded.
  - for-each-ref check dropped: 2 failed.
- Gap 10: no missing-delete refusal: 1 failed (criterion 19).
- Rule c, criterion 20 and case handling:
  - scratch not reserved: 3 failed.
  - lock.break not reserved: 1 failed.
  - Guard ignored: 3 failed.
  - Guard auto-broken: 3 failed.
  - Generic LOCKED instead of the guard error: 2 failed.
  - Case-sensitive reserved set: 4 failed.
  - Case-sensitive scratch prefix: 2 failed.
- One mutation survived. Making the lock's unlink throw on ENOENT gave 0 failures. Under the F3 invariant, that ENOENT cannot happen unless something outside capdesk deletes the file, so the mutation is equivalent in practice. The engineer declared that this has no unit seam. Recorded, not a gap.

## Criteria coverage (each has a test that fails without the change)
| Criterion | Tests |
| --- | --- |
| 1 | init.test.ts and writer-qe2 |
| 2 | init.test.ts, JSON and text halves |
| 3 | writer.test.ts and cli/book.test.ts |
| 4 | writer.test.ts |
| 5 | cli/book.test.ts (every registered mutating command), writer.test.ts, init.test.ts |
| 6 | writer.test.ts, cli/book.test.ts, writer-qe.test.ts (real processes) |
| 7 | writer.test.ts, writer-qe-gaps.test.ts (delete), git.test.ts |
| 8 | writer.test.ts and paths.test.ts |
| 9 | init.test.ts |
| 10 | cli/book.test.ts and config.test.ts |
| 11 | init.test.ts |
| 12 | cli/book.test.ts |
| 13 | cli/book.test.ts and config.test.ts |
| 14 | writer.test.ts and cli/book.test.ts |
| 15 | init.test.ts and writer-qe2 |
| 16 | writer-qe2; init.test.ts covered part of it |
| 17 | writer-qe2; the initBook order test covered the core side |
| 18 | writer.test.ts (in/x, scratch, sub/.git/config, exclude) and git.test.ts |
| 19 | writer.test.ts |
| 20 | lock.test.ts (hint, both files byte-identical) and writer.test.ts (snapshot) |

Probed and holding:
- a hard link to .git/config, written through the writer: the rename replaces only the link, and .git/config stays byte-identical;
- a planted symlink at .capdesk/lock.break: BOOK_LOCKED, and the symlink's target is not created;
- paths ignored by a nested .gitignore (imports/.gitignore `*`) and by core.excludesFile: committed, status clean (rule d).

## New gaps (all non-blocking)
1. Reserved-path rule holes (rule c and item 4).
   - The check is an exact match for .capdesk/lock.break and a prefix match on `.capdesk/scratch/`. So `.capdesk/lock.break/x` is accepted in any letter case, then written, ledgered and committed (exit 0). The guard path becomes a directory. Every later stale-lock break then gives BOOK_LOCKED "another capdesk process is breaking a stale lock". Its hint says to remove .capdesk/lock.break, and doing that deletes a ledgered file.
   - With .capdesk/scratch absent (as in a clone, because git does not track empty directories), the path `.capdesk/scratch` written as a file is also accepted.
   - Fix direction: refuse each reserved path and anything under it, and refuse the scratch entry itself.
   - Not blocking: no M0 command builds a .capdesk path from input. The literal scope text ("for .capdesk/lock.break") is met. The re-plan floor "no write into the reserved paths by any spelling" is not.
2. File-to-directory change across a failed commit jams auto-commit (a criterion 7 variant). Steps:
   - write `d` (committed);
   - delete `d` while pre-commit exits 1 (GIT_FAILED);
   - remove the hook;
   - write `d/x`: GIT_FAILED, and so are the next 3 writes of 3 tried.
   - Cause: the commit set holds `d`, which is in HEAD as a file and now a directory on disk. `git commit -- d` fails with "'d' does not have a commit checked out / unable to index file 'd'". Measured in a raw git repo too: the same commit without `d` exits 0.
   - Side effect: `add -A -f -- d` also stages any untracked or ignored file the owner keeps under d/.
   - Not blocking: it needs a delete, which M0 has none of (ADR-0009), plus a failed commit, plus a type change.
3. init on a repository whose .git/HEAD is corrupt but which has commits.
   - Steps: commit once, then write `garbage` into .git/HEAD.
   - hasHistory returns false, because for-each-ref fails. gitInit's `git init -q` exits 0 but leaves HEAD as garbage. init then makes .capdesk/ and the ledger, and the genesis commit fails: GIT_FAILED exit 1, with a half-made book. A re-run gives BOOK_EXISTS by the code path.
   - F5 checks rev-parse before `git init` but not after it.
   - Rare; not blocking.
4. The writer's own fixed paths are outside rule b (NFR-14). Route to Security/NFR with gap 8. Not a regression: the cause, append and lock creation through symlinked fixed paths, is unchanged by this fix round.
   - With `.capdesk` a symlink to a directory outside the book, a write of `a` appends the ledger entry outside: the outside ledger went from 2 to 3 lines, and the lock is created there too. That write and every later one then give GIT_FAILED.
   - With `.capdesk/ledger.jsonl` a symlink to an outside file, the write exits 0 and the outside file gains the entry line.
   - Precondition: the symlink is in the book. git stores symlinks, so a cloned book can carry one.

## Routed gap 11, not reopened: measured on Linux
On Linux with git 2.53.0, the NTFS spellings below are accepted by the writer as a first segment, then written and ledgered:
- `.git.`
- `.git ` (trailing space)
- `git~1`
- `.git::$INDEX_ALLOCATION`
git then refuses each of them (core.protectNTFS is on by default). So that write and every later write give GIT_FAILED, which is a jam, and the hint "the next successful write commits them" is false for these paths.

Other spellings, also on Linux:
- Accepted and committed (distinct names here; macOS is UNKNOWN - verify): `.g<U+200C>it/config` (ZWNJ, ignorable on HFS+), `.capdesk/lock.break<U+200D>`, `.capde<U+017F>k/ledger.jsonl` (long s), `.G<U+0130>T/config` and `.<U+FF47>it/config`.
- Refused: KELVIN SIGN in .capdesk.
This is evidence for rule e (Security/NFR), so it is no longer UNKNOWN on Linux. Gaps 8, 9 and 11 stay with their owners.

## Gate (final head 6bab330, Linux, Node v26.12.1, git 2.53.0)
- npm ci, then npm run -s build before the tests, because the race tests read dist/.
- npm run -s lint: exit 0.
- npm run -s typecheck: exit 0.
- npm run -s build: exit 0.
- npm test: exit 0. 46 files, 1050 tests passed, 0 failed. Coverage: lines 98%, statements 97.38%, branches 93.36%, functions 99.39%; src/core/book lines 96.76%.
- npx vitest run --reporter=json: exit 0. total 1050, passed 1050, failed 0, pending 0, todo 0, so N = 0.
- node scripts/check-licences.mjs: "check-licences: ok (package-lock.json)", exit 0.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings.", exit 0.
- Race stability: writer-qe-gaps.test.ts plus lock.test.ts ran 5 times in a row, 17 of 17 each time.
- Prettier and eslint are clean on the new file.

## Not run
- The plan's three PR records (built `init --json` on a temp directory, `git log --format=%B`, the ledger cat). Not run, for the guard reasons in the earlier notes. A human runs them once.
- macOS and Node 24.11 behaviour (CAP-004 CI matrix): UNKNOWN - verify.

## Guard notes
The worktree guard refused 2 compound commands: a raw git repro in the scratchpad, and an append heredoc that mentioned git. As it asked, I re-ran the repro inside a vitest probe, which runs git through execFileSync in a temp directory, and used the Edit tool for the append. Nothing was worked around. The probes are kept, uncommitted, at scratchpad probe-qe2.test.ts, with mutate.mjs and mutate-out*.txt.

Next: no failing criterion. The routed items go to the Security/NFR review: gap 8, rule e / gap 11 with the measurement above, new gap 4, the crash-mid-break residual and the engineer residuals. New gaps 1 to 3 go to the Tech Lead to schedule, as a follow-up ticket or a small fix before merge.
