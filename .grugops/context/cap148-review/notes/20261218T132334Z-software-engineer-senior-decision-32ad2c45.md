---
id: 20261218T132334Z-software-engineer-senior-decision-32ad2c45
kind: decision
by: software-engineer-senior
at: 2026-12-18T13:23:34.483Z
verified_by: 
confidence: high
refs:
  - CAP-148
supersedes: 
seal: sha256:aeceb9080437fdcdbbd66f093662c72d56ec8fb0e6fe7c1999bfdea76bfef07b
---

# CAP-148 code review (cap148-review), head 2fe307a3, base main 0bf5db89

Review: pass

Read: ticket CAP-148, Tech Lead d969c9bd, engineer fa081c58, ADR-0026 gf-arch21, `git diff 0bf5db89..2fe307a3` (3 files). Ran, single core (`taskset -c 0`, `--maxWorkers=1`), at 2fe307a3 with a clean worktree: cap148-init-ref 8/8, cap146-qe-init-ref 4/4, core/book/git.test.ts 16/16. No full suite.

## Correctness of `hasHistory`
- `for-each-ref --count=1 --format=%(refname)` lists names only and reads no object, so a ref naming a missing object (loose, packed, really lost) is listed and counts as history. This matches gf-arch21 as written ("lists at least one ref"); no Architect ruling needed.
- Empty repository: exit 0, no output, falls to HEAD (unborn) -> false. Garbage ref file: git skips it with a warning on stderr (piped, never echoed) -> false. Not-a-repository and empty `.git`: for-each-ref throws, `rev-parse --git-dir` fails -> false. Detached HEAD at a missing object with no ref: listing empty, HEAD fallback kept -> unchanged CAP-146 result. Catch and HEAD fallback kept as planned.
- `git()` passes explicit `--git-dir`/`--work-tree` and `execFileSync` without a shell, so the `%(...)` argument needs no quoting and no discovery into a parent repository happens.
- Reviewer probe (raw git 2.53.0, scratch, reftable backend): HEAD unborn main, `refs/heads/a` at a really lost commit. Plain `--count=1` exit 128; `--format=%(refname)` exit 0 printing `refs/heads/a`. So the fix also holds on reftable (was `UNKNOWN - verify` in the ticket). macOS git and promisor lazy fetch stay unmeasured.

## Test quality
Real git repositories built with raw git, no mocks. Lost form really deletes the loose object and asserts `cat-file -e` fails. Packed form writes `packed-refs` by hand with git's header (pack-refs refuses a missing object). Refusal checks exit, exact code, exact message and hint, `entries []`, absence of both object ids in stdout and stderr, no book path, and bytes of HEAD, packed-refs, main, a, b. Criterion 2 runs the remedy and checks whole book, 1 commit, clean status. Criterion 3 covers every listed true and false case. Engineer reports 7/8 red at base and M-148-1..4 killed by this file (M-148-5 by writer-qe2); consistent with the cases I read.

## Findings
1. INFO - `src/core/book/init.ts:170-171` comment ("pending the BA/PM scope reading: to accept history, drop this line...") is stale, but it predates this ticket and CAP-148 does not touch init.ts or change what that line does. It need NOT change in this ticket (coding rules 9 and 12; plan dropped it). Recommend a one-line backlog cleanup, or fold it into CAP-061 (the `hasHistory` signature ticket), which touches that call.
2. INFO - E-148-1 (QE's to approve): I read it as loosening nothing. Every old check survives behind the remedy (errors [], book paths, 1 commit, clean status), and the old `refs/heads/a` byte check becomes the wider `refStore` (HEAD, packed-refs, main, a). The first run adds exit 2, exact code and message, entries [], no lost id, no book path. The inverted test does not assert the hint (the new cap148 file does); not needed, since the old test had no hint check.
3. INFO - Criterion 1's "no new root commit" is shown through refs (main absent, `rev-parse b` == C, `rev-list --count b` 1), not by counting objects. That is enough because init refuses before any write; no change asked.
4. INFO - Comments updated are exactly the two the flag made stale; the catch comment now names when for-each-ref can still fail. Formatting via prettier matches the file's style.

## Coding rules (12)
Pass. Scope is the one flag, two stale comments, one new test file and the one planned E-line (5, 9, 10). No new abstraction, option or error handling (6, 7, 8). Style matches the CAP-146 test files (11). Nothing deleted beyond what the edit made stale (12). Assumptions and the out-of-scope items are stated in the dev note (1, 2).

Open, not mine: QE approval of E-148-1; Security pass to close S-1; T1 gate run by the Orchestrator.
