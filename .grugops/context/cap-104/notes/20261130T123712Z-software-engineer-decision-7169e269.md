---
id: 20261130T123712Z-software-engineer-decision-7169e269
kind: decision
by: software-engineer
at: 2026-11-30T12:37:12.313Z
verified_by: 
confidence: high
refs:
  - CAP-104
  - ADR-0004
supersedes: 
seal: sha256:2eb00e94af524931010b737af394276e5f8f60ef7cc78463ddf53981564b5e00
---

Software Engineer (senior), subtask cap-104-dev. CAP-104 implemented per the Tech Lead plan (note 8873b9c5), T1 to T5, red first. Branch `grugops/ticket-to-pr-CAP-104` from local main 3b1fe93 (isolated worktree; not pushed, not merged).

## Commits
- fed8273 T1 (tests only, red): new `test/core/book/commit-check.test.ts` (child_process wrapper; C1, C3, C5 x4, C6 x2, C7 x6, C8, C9, C10 core) and `test/cli/commit-check.test.ts` (node:fs `renameSync` seam; C2, C4, C7 CLI x2, C10 text, C11).
- 5068a36 T2 + T3: `src/core/book/git.ts` and `docs/commands.md:77`. This is the head before T4.
- 21debd2 T4 (declared, droppable): E-1, E-2, E-3 only. Final head.
- `git diff 3b1fe93 --stat`: docs/commands.md, src/core/book/git.ts, the 2 new tests, step2a.test.ts, cap080-qe.test.ts. Nothing else.

## What changed (git.ts)
- New `GIT_UNCONFIRMED: Errors` next to `GIT_FAILED`: code `GIT_FAILED`, message `git could not confirm that the commit matches the ledger`, hint `a file may have changed while capdesk committed it; run capdesk doctor`. There is no `file`.
- `commitBook`: the try/catch around the commit is unchanged (first pair). After it, outside it, `headMatches(root, entries, paths)` runs. It does `replay(entries)` (imported from chain.ts; no cycle) and, for each scope path except LEDGER_FILE, checks a write with `headBlob` + `bareSha256(bytes) === sha256` and a delete with `headRecord(...).state === "absent"`. The first mismatch or failed read returns the second pair. It reads through gitRead only, holds one blob at a time, and uses no blob-id shortcut. writer.ts, the signature, chain.ts, doctor.ts and codes.ts are unchanged.
- docs/commands.md:77 gains one ASCII sentence block. It holds the pair verbatim and says that files, entry and commit stay, nothing is reset or committed again, and the next write does not commit that path again. It names `capdesk doctor`. The "files and ledger stay consistent / next successful commit includes them" sentence is kept for the failed-commit case only.

## Red evidence (T1 at fed8273, code at 3b1fe93)
- test/core/book/commit-check.test.ts: 9 failed, 8 passed (17).
  - Failed: C1, C3, C5 (4: ls-tree fail/timeout, cat-file blob fail/timeout), C6 (2), C10. C1 and C3 fail because the write returns `{ok: true}` on the base.
  - Passed (guards): C7 (6), C8, C9.
- test/cli/commit-check.test.ts: 4 failed, 2 passed (6).
  - Failed: C2 (seam fired 1, then exit 0 where 1 is expected), C4 (exit 0 where 1 is expected), C10 text (exit 0), C11 (docs lack the pair).
  - Passed (guards): C7 clean init and clean adopt.
- Total red run: 13 failed, 10 passed. Green after 5068a36: 23 of 23.

## Head before T4 (5068a36): full suite
221 files, 5261 tests: exactly 4 failed, 5257 passed, and nothing else failed.
- step2a.test.ts:97 "the healthy path makes 5 read calls": it got 7 calls, the extra 2 being `ls-tree -z` and `cat-file blob`.
- step2a.test.ts:147 in "ls-tree failing" and "ls-tree timing out": `written.ok` is false, because the fault hit the check's ls-tree.
- cap080-qe.test.ts:429 "a write next to a 0002 whose lstat fails takes 0003": `result.ok` is false.

## E-1..E-3 (owner sign-off by name needed before merge; all in 21debd2)
- **E-1 test/core/book/step2a.test.ts:97.**
  - Before: `    expect(rec.calls.map((c) => c.args.slice(0, 2).join(" "))).toEqual([`
  - After (prettier wraps it to 3 lines, :97-99): `    expect(` / `      rec.calls.slice(0, 5).map((c) => c.args.slice(0, 2).join(" ")),` / `    ).toEqual([`
  - The list, the title and the limit loop are unchanged. The loop now also covers the check's 2 reads (10000 / SIGKILL).
  - The claim holds: step 2a makes the 5 calls named, first.
- **E-2 test/core/book/step2a.test.ts:131.**
  - Before: `    ["ls-tree", (a) => a[0] === "ls-tree"],`
  - After (prettier wraps it to 4 lines, :133-136): `    [` / `      "ls-tree",` / `      (a) => a[0] === "ls-tree" && a.includes(".capdesk/ledger.jsonl"),` / `    ],`
  - :147 (now :152) is unchanged.
  - The claim holds: a failure of step 2a's ledger ls-tree never refuses a write, and doctor still gives GIT_FAILED (both asserted, green).
- **E-3 test/core/book/cap080-qe.test.ts.**
  - :73 import, before: `const { HOST, makeBook, NOW, recordHandEdit, snapshot, tempDir } =`. After: `const { git, HOST, makeBook, NOW, recordHandEdit, snapshot, tempDir } =`.
  - After :425 (`recordHandEdit(root, stray);`), a fixture step is added: a 2-line comment, then `git(root, "add", "-A");` and `git(root, "-c", "user.name=t", "-c", "user.email=t@t.invalid", "commit", "-q", "-m", "fixture");` (prettier-wrapped).
  - :429 `expect(result.ok).toBe(true);` (now :443) and every assertion are unedited. Nothing was relaxed.
  - The claim holds: the write takes 0003, never reuses 0002, and never opens the stray. The stray's entry is now in HEAD, so it is outside the commit scope.
- No other existing test failed or needed a change. Nothing was STOPped.

## Latency (one clean applyChanges of one small path; median of 5; measured, never asserted)
- Before (code at 3b1fe93, tests at fed8273): 32.7 ms (28.7 to 42.3).
- After (5068a36): 35.4 ms (33.8 to 46.5).
- So the check adds about 2.7 ms, about 8%. This is lower than the TL's 11.4 ms per path on another run. Machine load differs.
- The probe was a throwaway vitest file, removed and never committed.

## Gate at final head 21debd2 (non-root user, Node v26, git 2.53.0)
- `npm ci` 0, `npm run lint` 0, `npm run typecheck` 0, `npm run build` 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: exit 0, 221 files, 5261 passed, 0 failed, 0 skipped, 0 todo. No timeouts: CAP-093's H3 property test passed in the full run, so it needed no re-run.
- Coverage: all files 98.43 stmts / 94.74 branch / 99.73 funcs / 99.01 lines. git.ts 97.43 / 92.47 / 100 / 99.23.
- `node scripts/check-licences.mjs`: ok. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: exit 0, no findings.
- No skip, todo, only, runIf, skipIf or retry. No registry row.

## Deviations from the plan
- C2 asserts OWNER_EDIT or FILE_MODIFIED at strategy.md (exactly one of them) plus UNCOMMITTED at strategy.md, as the ticket allows. It does not pin the whole doctor list.
- C5's cat-file fault is armed only after the commit call is recorded, so it targets the check's blob read.
- The C7 16 MiB commitBook case uses a deterministic byte pattern, not random bytes. It runs in-process under the suite's heap cap, and write-cap.test.ts:208 stays the real-writer guard, unedited.

Not checked: the CLI suite on macOS (CI matrix only); CAP-010's policy writes (not on main). Whichever of CAP-010 and CAP-104 merges second must run the full suite.
