---
id: 20261129T232548Z-software-engineer-decision-ea6ecd22
kind: decision
by: software-engineer
at: 2026-11-29T23:25:48.234Z
verified_by: 
confidence: high
refs:
  - CAP-080
supersedes: 
seal: sha256:741c43403b131c436cddc9dc6cb99f6030ae455253ca694de76bb4f260038c85
---

Software Engineer (mid) dev note, CAP-080, subtask cap-080-dev, 2026-11-29. Implements Tech Lead plan 941a6030 (T1 to T4) as written. No deviation.

## Branch and commits
Branch grugops/ticket-to-pr-CAP-080, from 9614e79 (local main, batch 12). Not pushed. Not merged.
- 822e1b6 test(book): red seam tests (T3), new test/core/book/read-hardening.test.ts, 13 cases.
- fc263c9 test(book): the three declared T4 integrity edits.
- 1d96a75 fix(book): T1 (read.ts) and T2 (versions.ts).
Order is red first: T3 and T4 were committed and run against the 9614e79 source before T1 and T2.

## Red-first evidence (9614e79 source, T3 + T4 in place)
`npx vitest run` on the three files: 12 failed, 41 passed (53). Log: /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/c80-red.txt.
- T3, 9 of 13 red: C1 EACCES and EIO (b dropped); C2 (FILE_MISSING instead of FILE_MODIFIED) and its never-opens case; C3 EACCES (`0002` instead of `0003`); C4 ENXIO and EOPNOTSUPP for readBookFile and readListedFile (unreadable with errno); C4 through readVersion; C4 through readHeads.
- T3, 4 guards pass on the old code as intended: C1 ENOENT, C1 no errno key on success, C3 ENOENT, C4 ELOOP/ENOENT/EACCES guards.
- T4, 3 of 3 red: the cap067 `sock` case, the cap067 race-at-open case, the read-walk ENXIO case.
After T1 and T2: `npx vitest run test/core/book/` 52 files, 759 of 759 passed.

## Criteria against tests (all in test/core/book/read-hardening.test.ts unless named)
1. listDir: "keeps b as kind other with %s ..." (EACCES, EIO; exact entries, JSON holds neither marker nor root); "drops b on ENOENT"; "sets no errno key on an entry whose lstat succeeds".
2. readVersion: "gives exactly one FILE_MODIFIED with the errno, no FILE_MISSING and no data" (exact object, `the stored version cannot be read (EACCES)`, file `positions/<name>`); "never opens the candidate" (an ENXIO open seam on the same path stays unused).
3. nextNumber: "gives 0003 when the lstat of 0002 throws EACCES"; guard "gives 0002 ... ENOENT".
4. Open: "readBookFile and readListedFile give not-regular with no errno for %s" (ENXIO, EOPNOTSUPP, toEqual with no errno key); "keeps ELOOP not-regular, ENOENT missing and EACCES unreadable with its errno" (both functions); "gives, through readVersion, ... not a regular file" (exactly one error); "gives, through readHeads, the heads file is not a regular file". The real-socket readVersion case is T4 edit 2.
5. No leak: every thrown error carries message `a\ncapdesk: OK: forged`; C1, C2 and C4 readVersion assert it is absent from the JSON of the result (C1 also the root path). No chmod, no skip, no skipIf, no todo in the file. Declared edits below. Skip count 0. Gate numbers below.

## The three declared test edits (integrity edits: expected values changed, none deleted, skipped or loosened)
1. test/core/book/cap067-version-cap-qe.test.ts, `sock` case in "refuses a symlink ... and a socket; every fd is closed", `readListedFile(root, "positions", "sock")`. Old `{ ok: false, reason: "unreadable", errno: "ENXIO" }`, new `{ ok: false, reason: "not-regular" }`. The open and fd counts (6, 2) are unchanged.
2. Same file, the race-at-open case. Retitled to "a socket swapped in for a listed file: not a regular file, no path in the message". First error's message. Old `the stored version cannot be read (ENXIO)`, new `the stored version is not a regular file`. The MISMATCH error and the fd check are unchanged. The stale header comment (line 11) was reworded, comment only: "(ENXIO for a socket swapped in)" became "(not a regular file for a socket swapped in)".
3. test/core/book/read-walk.test.ts, "maps an open ENXIO to not-regular, in hashBookFile and readBookFile" (retitled; old title "... while readBookFile keeps unreadable ENXIO"). `readBookFile(root, "f.txt")`. Old `{ ok: false, reason: "unreadable", errno: "ENXIO" }`, new `{ ok: false, reason: "not-regular" }`. The hashBookFile half is unchanged.
No other existing test is edited (git diff of test/ shows only these two files plus the new one).

## Source changes
- read.ts: DirEntry gains `errno?`; listDir keeps a non-ENOENT lstat failure as `{ name, kind: "other", errno }` and drops ENOENT (doc comment updated, the key is set only on failure); openRegular maps ENXIO and EOPNOTSUPP to not-regular beside ELOOP, with no errno; hashBookFile's now-unreachable ENXIO/EOPNOTSUPP branch is removed (`if (!opened.ok) return opened;`), behaviour unchanged, still pinned by read-walk.test.ts. locate, walkBook, readPath, exports and config.ts are untouched.
- versions.ts: readVersion checks `entry.errno !== undefined` right after `const file`, before the kind check, and pushes FILE_MODIFIED `the stored version cannot be read (<errno>)` without opening; candidates' doc comment updated. nextNumber needed no code change.

## Gate (Linux, Node 26, worktree of the branch, head 1d96a75)
- npm ci: ok.
- npm run lint: exit 0 (`eslint .` in the worktree, and `npx eslint . --ignore-pattern '.claude/'` exit 0).
- npm run typecheck: exit 0. npm run build: exit 0.
- npx vitest run --coverage: exit 0, 3016 tests, 3016 passed, 0 failed, 0 skipped, 0 todo. Coverage report printed: Statements 98.1%, Branches 94.34%, Functions 100%, Lines 98.72%. read.ts 99.43 / 98.85 / 100 / 99.3 (line 100 uncovered); versions.ts 100 / 94.66 / 100 / 100. No load timeout hit.
- node scripts/check-licences.mjs: ok.
- prettier --check on the 5 changed files: clean.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: "No findings", exit 0. N = numPendingTests + numTodoTests = 0 from the JSON reporter.

## Notes for QE and Security
- Caller texts that change (from the plan): readHeads ENXIO is now "the heads file is not a regular file" (pinned by the new readHeads case); doctor INSTALL_DRIFT and scan CHAIN_BROKEN ENXIO texts become each caller's not-regular text (no test pins them, as the plan measured); store.ts gives FILE_MODIFIED instead of FILE_MISSING for a head whose lstat fails.
- macOS EOPNOTSUPP: UNKNOWN - verify on a real macOS leg; the seam covers the code path, the real socket covers Linux ENXIO.
- After CAP-062 merges, readCandidates' loop takes the same errno branch (Tech Lead merge order).

Not checked: a real unsearchable directory (no chmod fixture by design, so the EACCES path is proven through the seam only); doctor seam tests for the install and ledger ENXIO texts (none asked for); macOS.
