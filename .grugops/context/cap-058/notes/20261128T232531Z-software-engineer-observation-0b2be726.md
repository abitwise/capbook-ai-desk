---
id: 20261128T232531Z-software-engineer-observation-0b2be726
kind: observation
by: software-engineer
at: 2026-11-28T23:25:31.628Z
verified_by: 
confidence: high
refs:
  - CAP-058
  - test/build/invisible-chars.test.ts
  - test/core/positions/rows.test.ts
  - test/core/positions/rows-qe.test.ts
supersedes: 
seal: sha256:d898cb5baf20ce76bc8f1c1df0f0f9cee876bd73d1627296682a8c85054dc516
---

CAP-058 implementation, software engineer (mid), subtask cap-058-dev. Branch `grugops/ticket-to-pr-CAP-058`, cut from local main 1c360d5. Head 9424340. Two commits:
- 31cbb5c test(positions): the 4 raw characters written as visible escapes (T2).
- 9424340 test(build): the guard `test/build/invisible-chars.test.ts` (T1).

I wrote the guard first and ran it red on the base tree, then made the escapes (T2); the commits are ordered escapes first so no commit is red. No deviation from the plan. The escapes were made by `escape.mjs` in the scratchpad, which builds the backslash with `String.fromCharCode(92)`; no escape was typed into a tool parameter. Files changed: `test/build/invisible-chars.test.ts` (new, 115 lines), `test/core/positions/rows.test.ts` (2 lines), `test/core/positions/rows-qe.test.ts` (1 line). No `src/`, `package.json`, `package-lock.json` or config change.

## Red run at base (criterion 5, base half)
`npx vitest run test/build/invisible-chars.test.ts` with the guard present and T2 not yet made: 2 passed, G3 failed with exactly these 4 messages:
- `test/core/positions/rows-qe.test.ts:209: U+202E`
- `test/core/positions/rows.test.ts:391: U+202E`
- `test/core/positions/rows.test.ts:391: U+2028`
- `test/core/positions/rows.test.ts:410: U+202E`

## Criteria
1. PASS. `git grep -nP '<invisible-set class>' -- src test` at head: 0 lines, exit 1. At the base (before T2, same working tree) it printed the 3 lines (rows-qe 209, rows 391, rows 410).
2. PASS. Scratchpad script `crit2.mjs` takes each line from `git show main:<file>` and `git show HEAD:<file>`, extracts the one double-quoted token, `JSON.parse`s it and prints code points. Base and head are equal to the ticket's lists:
   - rows.test.ts:391 = U+001B U+009B U+202E U+2028 U+0078;
   - rows.test.ts:410 = U+009B U+0033 U+0031 U+006D U+202E U+0065 U+0076 U+0069 U+006C U+0000;
   - rows-qe.test.ts:209 = U+202E.
   Also `grep -nP '\x5cu(202e|2028)'` shows the 4 visible escapes at lines 391, 410 and 209 (the tool output shows them as text, not as raw characters).
3. PASS. `git diff main..HEAD --numstat` for the two files: rows.test.ts 2 2, rows-qe.test.ts 1 1; `git diff -U0` shows only the 3 lines. `npx vitest run test/core/positions --reporter=json`: 186 tests, 186 passed, 0 pending at base and at head. Full suite at head: 1067 tests, 1067 passed, 0 skipped (the guard adds 3).
4. PASS. G1: the 11 synthetic code points (U+007F, U+009F, U+00AD, U+061C, U+180E, U+200B, U+202E, U+2066, U+FEFF, U+FFFB, U+E0001), built with `String.fromCodePoint`, one per line, give the 11 exact messages `x/s.ts:N: U+XXXX`. G2: visible ASCII, tab, LF, CR and U+007E, U+00A0, U+200A, U+2010, U+2027, U+202F, U+205F, U+2070, U+FEFE, U+FFFC give `[]`.
5. PASS. At head the guard passes in `npm test` (G3 asserts the list includes `src/index.ts` and its own file). Base half: the red run above names exactly the 4 characters.
6. PASS. The grep over `test/build/invisible-chars.test.ts` prints 0 lines (both `git grep -P` and plain `grep -P`, exit 1).
7. PASS. See the gate below. `git diff main..HEAD --stat -- package.json package-lock.json` is empty.

## Gate at head 9424340
- `npm run lint` (plain `eslint .`; it did not run out of memory in this worktree): exit 0.
- `npm run typecheck`: exit 0.
- `npm test` (vitest with coverage): exit 0, 50 test files, 1067 tests passed.
- `npm run build`: exit 0.
- Vitest JSON over the whole suite: 1067 total, 1067 passed, 0 pending, 0 todo, 0 failed.
- `node scripts/check-licences.mjs`: ok (package-lock.json).
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.
- `npx prettier --check` on the 3 files: clean.

Not checked: the guard reads files as UTF-8 text, so a binary file under `src/` or `test/` would need a rule later (out of scope). I did not run the guard against other in-flight branches; the plan measured them (they carry only the same 4 inherited characters).
