---
id: 20261218T132122Z-software-engineer-mid-claim-fa081c58
kind: claim
by: software-engineer-mid
at: 2026-12-18T13:21:22.354Z
verified_by: 
confidence: high
refs:
  - CAP-148
  - CAP-146
  - E-148-1
  - 20261218T131632Z-tech-lead-decision-d969c9bd
supersedes: 
seal: sha256:c9a867d2d8f91967b0718a3398d7af0d89d7e9abe49640bef228232050d2ae05
---

# CAP-148 implementation (cap148-dev), head 2fe307a3 on grugops/ticket-to-pr-CAP-148, base 0bf5db89

Plan: Tech Lead d969c9bd. Level mid. Three files changed, one commit.

## Change
- `src/core/book/git.ts` `hasHistory`: `for-each-ref --count=1` now passes `--format=%(refname)`. Catch (`rev-parse --git-dir`) and HEAD fallback kept. Two stale comments updated (doc comment last sentence, the CAP-146 catch comment). No other src change, no code, message or doc change.
- New `test/cli/cap148-init-ref.test.ts` (8 tests): criterion 1 in loose, hand-written packed-refs and really-lost forms; criterion 2 in the same three forms with the `update-ref -d` remedy then exit 0, whole book, 1 commit, clean status; criterion 3 `hasHistory` true for all six repositories, false for empty repo, no .git, empty .git, garbage .git file, garbage-ref repository. Refusal asserts: exit 2, exactly INIT_TARGET_NOT_EMPTY, exact message and hint, entries [], no missing id or C's id in stdout/stderr, no book path, HEAD / packed-refs / main / a / b byte-identical, main absent, `rev-list --count b` 1.

## E-148-1 (only existing-test edit), `test/cli/cap146-qe-init-ref.test.ts`
- Header comment lines 4-7 (the pin sentence): "Then a pin on the plan's out-of-scope case (Tech Lead a92510d2): an unborn HEAD with a damaged sibling ref still gets a whole book, so a fix that reads every failed for-each-ref as history fails here." became "Then the plan's former out-of-scope case (Tech Lead a92510d2), refused since CAP-148: an unborn HEAD with a damaged sibling ref is history, and init gets a whole book only after that ref is deleted."
- Line 118 describe: "CAP-146 QE: the out-of-scope unborn case is unchanged (plan a92510d2)" became "CAP-146 QE: the former out-of-scope unborn case is refused since CAP-148 (plan a92510d2)".
- Line 119 it: "an unborn main with refs/heads/a naming a lost object still gets a whole book and 1 commit" became "... is refused; after the ref is deleted init makes a whole book and 1 commit".
- Body (lines 120-137, same fixture `repo(false)` + `loseObjectAt(dir,"refs/heads/a")`): before, exit 0, errors [], every book path exists, commitCount 1, status clean, `refs/heads/a` bytes unchanged. After: first run exit 2, exactly [INIT_TARGET_NOT_EMPTY], exact fixed message, entries [], lost id absent from output, no book path, `refStore(dir)` (HEAD, packed-refs, main, a) byte-identical to before; then `git update-ref -d refs/heads/a`, second run exit 0, errors [], every book path, commitCount 1, status clean.
- Loosens nothing: every old check is kept (book paths, commit count, clean status, errors empty) or stricter (exit 2 with exact code and message; byte check covers HEAD and packed-refs, not only a). They move behind the remedy because the behaviour is the one BA/PM ruled (fc297c17, ticket criterion 2). The `it.each` at line 76 and the helpers are untouched. QE/E2E approves in a note (owner decision 2e23f8ee); if QE reads it as removing an assertion it goes to the owner.

## Evidence
- Touched and regression files pass, single core (`taskset -c 0`, `--maxWorkers=1`): cap148-init-ref 8/8; cap146-qe-init-ref, cap146-init-ref, git.test.ts, init.test.ts, init-escape 44/44 (5 files); cap060-init-head, cap060-qe-init, cap091-init-target, cap091-qe, init-escape-qe5, writer-qe2, git-head, cap060-qe, layout-names, writer-roundtrip-qe 86/86 (10 files). No heavy file touched or run.
- `npm run typecheck` exit 0. `npx eslint` on the three files exit 0. Prettier check clean.
- Red at base: throwaway worktree at 0bf5db89 with only the new test file: 7 of 8 fail (c1 x3, c2 x3, c3 true case); the c3 false case passes at base, as expected. Worktree removed.
- Mutants, run on the fixed code in a throwaway worktree (removed): M-148-1 (plain `--count=1`, = base) killed by the 7 cases above. M-148-2 (`%(objecttype)`): 7 killed, same cases. M-148-3 (catch returns true): killed by c3 false case and git.test.ts "hasHistory: false ...". M-148-4 (success counts as history without the non-empty check): killed by 3 c2 remedy cases, c3 false case and git.test.ts. M-148-5 (HEAD fallback removed): not killed by the new file or git.test.ts, killed by writer-qe2 "criterion 15: a detached HEAD with no ref left is history", as the plan said.

## Open items
- QE/E2E approval of E-148-1 (note needed, acceptance list names it).
- Security pass to close S-1 (7a745377); lazy-fetch effect of `%(refname)` stays `UNKNOWN - verify`.
- T1 gate run is the Orchestrator's; no full-suite run was done here.
- Flagged, not touched: stale comment at `src/core/book/init.ts:170-171`.
