---
id: 20261129T201351Z-software-engineer-decision-10b202db
kind: decision
by: software-engineer
at: 2026-11-29T20:13:51.784Z
verified_by: 
confidence: high
refs:
  - CAP-073
  - ADR-0002
supersedes: 
seal: sha256:52e7927aaf598e199f3b07446532628c6cdc1cc31a5fc0ed1b5f06995c82bf32
---

CAP-073 dev note (subtask cap-073-dev, mid). Branch grugops/ticket-to-pr-CAP-073, from local main 46df4f9. Head 8755ff4. Followed Tech Lead plan 66f7ab76, T1 to T6. No push, no merge, no board edit. This note is not committed.

## Commits (46df4f9..8755ff4, 7 commits, red first each time)
1. bdea8dc T1 red: checker cases, criteria 1 to 5 (test/build/src-layout.test.ts).
2. ac4b96a T2 green: checker (folder-segment condition, relativeOk, contract-module node: list).
3. 7f3b20d T3: the two declared case edits (criterion 6).
4. 41cfff5 T4a red: new test/lint/core-host-globals.test.ts, criterion 7 (named bans, plus src/cli cases) and the process-ban case of criterion 9.
5. 5f28fcf T5a green: File, Event, URL in coreGlobals (eslint.config.js), tag `ADR-0002 rule 1, gf-arch40`.
6. da1951a T4b red: criterion 8 (12 cases) and the 4 allow-list accept cases of criterion 9, appended to the same lint file.
7. **8755ff4 T5b green, the ALLOW-LIST COMMIT** (owner veto point): the tier (a) block (no-undef error; Buffer, TextEncoder, TextDecoder, process readonly) and the `coreHostGlobals` const. Its message names the veto.

Veto: `git revert 8755ff4 da1951a`. Measured: it applies without conflict, leaves the 17 criterion 7 and process-ban cases green and `npm run lint` at exit 0 (revert aborted afterwards, tree clean). The three named bans stay.

## Criteria against tests
test/build/src-layout.test.ts for C1 to C6, test/lint/core-host-globals.test.ts for C7 to C9. 34 checker cases, the 2 edits, and 33 lint cases.
- C1: describe "folder names are lower-case ASCII (CAP-073, ...)", it.each "refuses %s with one layout line", 6 cases (Cyrillic o written as the escape in source).
- C2: same describe: "gives one layout line for src/Core/x.ts", "leaves the file name to the file-type rule" (x.TS gives only the file-type line), "accepts %s" (a-b_c.1 and src/cli/sub): 4 cases.
- C3: describe "data-only holds through imports (CAP-073, gf-arch40)", "refuses %s importing %s", 9 cases, each exactly one import-boundary line.
- C4: same describe, "accepts %s importing %s", the 14 listed cases (BA/PM corrected the count to 14, gf-plan49). No 15th added.
- C5: "gives one line, not two, for a specifier both rules refuse" (`../book/y.js?x`).
- C6: the two edited cases, see below.
- C7: "bans %s in <tier>", 12 cases (4 texts x book, context .mts, model): a no-restricted-globals message on `'File'`, `'Event'` or `'URL'` with the tag (presence, not count). "gives no error for %s in src/cli", 4 cases (no no-restricted-globals, no no-undef).
- C8: "refuses %s in <tier>", 9 cases, a no-undef message. "gives no no-undef for %s in src/cli", 3 cases.
- C9: "accepts %s in src/core/book", 3 cases (TextEncoder, TextDecoder, Buffer.from); "accepts a local File in src/core/model"; "keeps the process ban in src/core/model" (message holds gf-arch14).
- C10: the gate below. The real-run case "passes on the tracked files of this repository" passes (all of test/build green).
Lint cases: 12 + 4 + 9 + 3 + 4 + 1 = 33.

## Red-first evidence
- bdea8dc: `npx vitest run test/build/src-layout.test.ts`: 15 failed, 136 passed. Red = 6 criterion 1 + 9 criterion 3 cases. Criteria 2, 4, 5 pass.
- ac4b96a (T2): test/build 2 failed, 243 passed. Exactly the two declared cases, with these lines:
  - "accepts relative paths that leave src/core and come back": `src/core/model/x.ts: import-boundary rule: ../../cli/../core/y.js` and `src/core/model/x.ts: import-boundary rule: ..`.
  - "accepts the named subpaths, bare and relative specifiers": `src/core/model/x.ts: import-boundary rule: ../../cli/../core/y.js` and `src/core/model/x.ts: import-boundary rule: ../../../src/core/y.js`.
  These are the criterion 6 red proof. src-layout-qe.test.ts passes unedited.
- 7f3b20d (T3): test/build 245 passed.
- 41cfff5: lint file 12 failed (criterion 7, core tiers), 5 passed.
- 5f28fcf: test/lint 18 files, 680 tests passed.
- da1951a: 9 failed (criterion 8, core tiers), 24 passed of 33.
- 8755ff4: test/lint plus test/build 24 files, 941 tests passed.

## Declared hunks (criterion 6, in 7f3b20d, test/build/src-layout.test.ts only)
- "accepts relative paths that leave src/core and come back": `checkSrc(["src/core/model/x.ts"], reading(text))` became `checkSrc(["src/core/positions/x.ts"], reading(text))`.
- "accepts the named subpaths, bare and relative specifiers": `checkSrc(["src/core/model/x.ts", "src/core/book/x.ts"], read)` became `checkSrc(["src/core/positions/x.ts", "src/core/book/x.ts"], read)`.
- Each hunk also gains one comment line: "CAP-073 criterion 6 (gf-arch40): the importer is tier (a), so the path shape is still tested." Every specifier string and both test names are unchanged. Changed, each gives [].
- No other existing test is edited. Other changes to the file are the checker code (ac4b96a), one header comment line, and appended describes.

## Gate (clean tree, head 8755ff4, Node v26, Linux)
- `npm ci` exit 0.
- `npm run lint` exit 0. `npm run typecheck` exit 0. `npm run build` exit 0.
- `npx vitest run --coverage`: exit 0, 126 files, 2741 tests passed, 0 failed, 0 skipped. Coverage printed: all files 98.26 statements, 94.83 branches, 100 functions, 98.66 lines (threshold 80). No timeout, no re-run needed.
- `node scripts/check-licences.mjs` exit 0.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings", exit 0.
- `npx prettier --check eslint.config.js test/build/src-layout.test.ts test/lint/core-host-globals.test.ts`: all formatted.
- `git diff 46df4f9 -- src`: empty (0 lines). `git diff --stat 46df4f9 HEAD`: 3 files only: eslint.config.js (+26), test/build/src-layout.test.ts, test/lint/core-host-globals.test.ts (new, 122 lines).

## Deviations (minor; none changes a criterion)
- Commit split: the plan names one red lint step and one green config step. To make the allow-list a clean revert I split the lint file into two red-first pairs (named bans, then allow-list). The final file holds the 33 cases of the plan.
- coreGlobals entries: three `[name, reason]` pairs mapped to messages (File.lastModified, Event.timeStamp, URL.createObjectURL each get their own reason) instead of one shared message. Each message holds the exact tag `ADR-0002 rule 1, gf-arch40`.
- Header comment: the plan said "lines 22 to 24, in one line". The file header is lines 1 to 3; lines 22 to 24 are the gf-arch26 node: comment inside the slice that src-layout-qe extracts. I added one line to the top header and left lines 22 to 24 alone. The new checker code sits after `const dataOnlyTier` and before `moduleSpecifiers`, and uses no new import.
- A tool guard refused two compound commands (it read "digits" in a heredoc as a git form). I split the commands and used the Edit tool. No guard was worked around.

## For review
- Security/NFR item 3: other contract-module spellings and a self-import of a contract module are refused (fail closed), as planned. They have no separate cases.
- Item 7: `NodeJS.*` and `BufferEncoding` type references in src/core now fail no-undef; none exist on this head (real `npm run lint` exit 0).
- Item 10 (macOS case-only rename) is not touched: `UNKNOWN - verify`.
