---
id: 20261129T001212Z-software-engineer-observation-85e2e7cc
kind: observation
by: software-engineer
at: 2026-11-29T00:12:12.229Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - FEAT-003
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0026
  - NFR-01
  - NFR-10
  - NFR-14
  - grugops/ticket-to-pr-CAP-015
  - 0f088ab
  - src/core/book/read.ts
  - src/core/book/versions.ts
  - src/core/positions/version.ts
  - src/core/positions/diff.ts
  - test/core/book/read.test.ts
  - test/core/book/versions.test.ts
  - test/core/positions/version.test.ts
  - test/core/positions/diff.test.ts
  - test/helpers/versions.ts
  - test/fixtures/positions/version-escape.yaml
  - 20261128T234714Z-tech-lead-decision-36c74e48
  - 20261128T235756Z-architect-design-decision-f190890a
supersedes: 
seal: sha256:fa86ca48a450d951292f920b75f19386a4053c8426028ba6b04a2d97b623264e
---

Software Engineer (senior), subtask cap-015-dev, round 1: tasks T1 to T4 of the Tech Lead plan (note 20261128T234714Z-tech-lead-decision-36c74e48). The subtask stays open: T5 to T7 and the PR wait for CAP-007 on main.

Branch grugops/ticket-to-pr-CAP-015, cut from local main 1c360d5. Head 0f088ab. Not pushed.
- 1212e67 test(core): RED tests (T1 to T4)
- 0f088ab feat(core): the four modules; test expectations fixed to main's stringifyBook

## Done
- T1 src/core/book/read.ts: listDir and readBookFile per ADR-0004 gf-arch24 item 2. Each path component must match its parent's listing exactly and be a real directory by lstat. Files open with O_RDONLY|O_NONBLOCK|O_NOFOLLOW, then fstat, and are hashed while read (64 KiB chunks). Results carry a fixed reason and an ASCII errno only. A malformed relative path throws TypeError (a programming error).
- T2 src/core/book/versions.ts: readHeads, readVersion, candidates, nextNumber (BigInt, so it widens past 9999), stateYaml, plus the exported helpers fileModified and decodeUtf8. R1 and R2 as ratified in gf-arch25. FILE_MISSING puts the id in data.missing[field]. Tests can pass opts.sha256 to inject a hash. An extra state.yaml key in `field` is cut at 64 code points (ADR-0007 gf-arch15), and the message says so.
- T3 src/core/positions/version.ts: a strict zod schema 1, serializeVersion (key order as the plan gives it; rows sorted with byCodeUnit), parseVersion (R1: one FILE_MODIFIED naming the file) and buildScoped (carry forward as the same objects, AS_OF_BEFORE_HEAD with field as-of and the plan's message and hint, `unchanged` by string equality). Also the golden test/fixtures/positions/version-escape.yaml.
- T4 src/core/positions/diff.ts: diffVersions per ADR-0007 gf-arch22. A null base puts everything in added (SA-Q65 (a)). No renderer.
- test/helpers/versions.ts: parseYaml, snapshot, V1 builders, storeVersion, writeState.

## Criteria these tests already prove (library or pure form)
- c3, head and parent halves: one changed byte gives exactly 1 FILE_MODIFIED naming that file, no bytes returned, and the snapshot unchanged (test/core/book/versions.test.ts).
- c12, library form, every bullet: V1 changed; V1 deleted (FILE_MISSING, field parent, data.missing.parent); V2 deleted (field positions); positions: "abc" (FILE_MODIFIED, field positions); state.yaml deleted (FILE_MISSING, file .capdesk/state.yaml). Each has exactly 1 error and an unchanged snapshot. The snapshot hashes the files only. The ledger and git HEAD parts of NFR-10 need CAP-007's book and come with T6.
- c14, library form: both halves (test/core/positions/diff.test.ts).
- c1, pure half: B's rows and accounts entry carried forward deep-equal, B's serialised lines byte for byte in both files, parent = head id. The stored half (state.yaml moves, 1 ledger entry, 1 commit) is T6.
- c5, pure half: same rows and as-of give unchanged; "12.50" against "12.5" builds a version. The NO_CHANGE warning, no file, no ledger entry and git HEAD unchanged are T5 and T6.
- c6, pure half: an earlier as-of gives AS_OF_BEFORE_HEAD. "Book unchanged" through the store is T6.
- c7, serialiser half: NO and X+U+202E+U+200B+U+0085+Y round-trip, none raw, NO double-quoted, byte-equal to the golden. Storing through the writer is T6.
- NFR-14, read side: a symlink, FIFO or directory as a candidate or as state.yaml gives FILE_MODIFIED and is never opened. A symlinked positions/ or .capdesk/ gives FILE_MISSING. FIFO cases return without hanging.
- NFR-01: property test (fast-check) that shuffled rows and accounts give identical bytes.

## Still owed by T5 to T7 (after CAP-007 is on main)
- T5 writer.ts applyChangesOrUnchanged (NO_CHANGE: no file, no ledger entry, no git call). applyChanges stays unchanged.
- T6 store.ts storeScopedVersion under the lock. Tests for c1 stored, c2 (FILE_IMMUTABLE), c5 and c6 through the store with the full NFR-10 compare, c7 through the writer, init's state.yaml bytes = stateYaml({policy: null, positions: null}), and numbering 0002 after 0001.
- T7: register FILE_MODIFIED, FILE_MISSING, AS_OF_BEFORE_HEAD (error, exit 2) and NO_CHANGE (warning, exit null) in src/core/codes.ts, docs/commands.md and test/core/codes.test.ts. Then swap the local types to Extract<ErrorCode, ...>: VersionReadCode in versions.ts and AsOfBeforeHeadCode in version.ts.
- At the rebase: import CAP-007's parseBook, drop the ParseYaml parameter (readHeads, parseVersion), and drop the test stand-in parseYaml in test/helpers/versions.ts. Each spot is marked `shortcut:` in code.

## Deviations from the plan (and why)
- The plan says T1 to T4 import nothing from CAP-007, but T2's readHeads and T3's parseVersion need parseBook, which is only on CAP-007. So both take the YAML reader as a parameter (type ParseYaml, the same result shape as parseBook), and the tests pass an ADR-0001-options stand-in. Recorded as shortcuts.
- Codes: T7 registers them, so T2 and T3 use local string-literal code types, as the brief asked.
- Main's stringifyBook double-quotes keys as well as values (ADR-0002 rule 4, gf-arch18). So stored versions and stateYaml write `"policy": null`, and the plan's T2 example text `policy: null` does not match. T6 must check that CAP-007's initBook bytes equal stateYaml after the rebase. Both use stringifyBook, so they should match.
- A lone surrogate in an account id does not throw: yaml writes it as an ASCII escape and it round-trips. The test asserts that.
- Schema additions beyond the plan's list: account entries are unique, (account, instrument) and (account, currency) keys are unique, and every row's account has an accounts entry. An intact file that breaks these gives FILE_MODIFIED (R1). Reason: the diff and buildScoped key on them. instrument uses the ADR-0006 instruments id pattern. origin.import.format and source are any non-empty string, so a later JSON import is not refused.
- readVersion: a FILE_MODIFIED candidate next to an intact match still refuses with only the FILE_MODIFIED (R2: errors first).

## Gate on head 0f088ab
- npm run lint: exit 0. The plain command ran with no out-of-memory error, so no ignore pattern was needed.
- typecheck (tsc --noEmit): exit 0.
- npm test (vitest run --coverage): 53 files, 1170 passed, 0 failed. Lines 98.36% overall (threshold 80). New files: read.ts 95.58% lines, versions.ts 94.66% lines.
- npm run build: exit 0.
- vitest JSON: 1170 total, 0 pending, 0 todo, so the skip count is 0. Three it.skipIf(isRoot) cases (mode-000 EACCES) follow the input-file.test.ts precedent and ran here as non-root.
- node scripts/check-licences.mjs: ok.
- node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0: no findings.
- prettier --check on the changed files: clean.
- Invisible-character scan (grep -P, the ADR-0002 escape-set class) over the 10 new files: 0 lines, and every new src file and the golden are pure ASCII. git grep over src, test and docs finds 3 lines, all already on main (test/core/positions/rows*.test.ts), none of them mine.
- No dependency change: package.json and package-lock.json are untouched.

Not checked: macOS. The FIFO, symlink and O_NOFOLLOW tests ran on Linux only. Also UNKNOWN - verify: whether CAP-007's initBook writes exactly stateYaml's bytes (T6 checks it).
