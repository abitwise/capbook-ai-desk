---
id: 20261129T112224Z-qe-e2e-observation-0ea4ceef
kind: observation
by: qe-e2e
at: 2026-11-29T11:22:24.842Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0007
  - test/cli/init-escape-qe5.test.ts
supersedes: 
seal: sha256:331ee503a88059b864fd3fb0b74727624adb7d6373397bad4aa347845a2719d7
---

cap-007-qe5, QE short delta check of the CAP-007 G1/G2 fix, 2026-11-29. Linux, Node 26, fresh `npm ci`. Scope: d3a2bba..c9ac112 only. Inputs: my delta note 20261129T110604Z-qe-e2e-observation-846b8780 (the G1 and G2 bar), engineer note 20261129T111514Z-software-engineer-decision-1221a056, Tech Lead acceptance 20261129T111731Z-tech-lead-decision-def1367e ("For QE" list). Branch grugops/ticket-to-pr-CAP-007 switched to cleanly in my worktree (no other worktree held it).

## Result: PASS

G1 and G2 are closed on the built CLI. The tests meet the 846b8780 bar. No blocking gap. G3 and the backslash point are for Security/NFR (cap-007-sec4) and the Architect (gf-arch31); I do not rate them.

## Scope of the diff
- `git diff --name-status d3a2bba c9ac112`: M src/cli/commands.ts, A test/cli/init-escape.test.ts. Nothing else. +76 -2.
- commands.ts: one import of escapeValue from ../core/model/escape.js; `text` prints `escapeValue(String(result.data.book))`; `refusalText` maps each entry through `escapeValue(String(name))`. No other line changed.
- test/core/book/init.test.ts and test/cli/merge-escape-book-qe4.test.ts: `git diff --stat d3a2bba c9ac112` on both prints nothing, so they are byte-unchanged.

## G1 and G2 on the built CLI (dist built at c9ac112, spawned with node dist/cli/index.js)
- G1: a directory holding one file named "a" + LF + "capdesk: OK: forged " + U+202E. Text: exit 2, stdout empty, exactly 1 stderr line starts with `capdesk:` and it is INIT_TARGET_NOT_EMPTY, then the hint, then `a\x0acapdesk: OK: forged \u{202e}` (backslashes literal). `--json`: exit 2, data.entries equals [the raw name]. Meets the bar.
- G2: `--book <tmp>/t2` + LF + "capdesk: OK: forged". Text: exit 0, stdout is one line `initialised a book in <tmp>/t2\x0acapdesk: OK: forged` + LF, no `capdesk:` line. `--json` on a fresh directory: exit 0, data.book exact. Meets the bar.
- The G2 `--json` case in init-escape.test.ts runs on a second fresh directory. I accept that shape: a re-run on the first one refuses with BOOK_EXISTS, so it could not test data.book.
- init-escape.test.ts asserts each point of the bar as written: exit codes, exactly 1 problem line and its code (G1), one LF and no `capdesk:` line on stdout (G2), the literal escaped text, and the exact `--json` values.

## Existing tests
- merge-escape-book-qe4.test.ts: 17 of 17 pass, file unchanged.
- init.test.ts "criterion 2: a non-empty dir gives INIT_TARGET_NOT_EMPTY with the sorted names in data only": passes, unchanged.
- Answer to the Tech Lead's question: that test does NOT pin the full stderr. It pins every line after the INIT_TARGET_NOT_EMPTY line exactly as ["a.csv", "notes.txt", ""], but only after filtering out lines that start with `  hint:`, and it does not pin the problem line or the line count. It also pins stdout "". That is enough to pin the criterion 2 name format (bare, one per line, no indent, sorted). The new criterion 2 guard in init-escape.test.ts only checks `endsWith("a.csv\nnotes.txt\n")`. So I added an exact structure pin (below).

## New tests (artifact)
Commit a2211f7 on grugops/ticket-to-pr-CAP-007 (parent c9ac112), one new file test/cli/init-escape-qe5.test.ts, 3 tests, all green. No existing test and no production file changed. No .skip/.only/.todo/fails; no raw non-ASCII or control byte (CAP-058; grep finds none); prettier and eslint clean.
- Tab and CR in entry names ("t" + TAB + "ab", "c" + CR + "capdesk: OK: forged"): text exit 2, stdout empty, no raw TAB or CR in stderr, exactly 5 split parts: problem line, hint, `c\x0dcapdesk: OK: forged`, `t\x09ab`, "". `--json` gives both raw names in order.
- Tab and CR in --book ("x" + TAB + "y" + CR + "capdesk: OK: forged"): text exit 0, stdout exactly `initialised a book in <parent>/x\x09y\x0dcapdesk: OK: forged` + LF. `--json` on a fresh directory gives data.book exactly.
- Criterion 2 refusal, full structure: stderr is exactly [`capdesk: INIT_TARGET_NOT_EMPTY: <dir> is not empty: 2 entries found`, a `  hint: ` line, "a.csv", "notes.txt", ""], stdout "".
- Why tab is worth a test: escapeDocument keeps tab, so only escapeValue turns it into \x09. Mutation check: I replaced escapeValue in both renderers with an LF-only escape (`replaceAll("\n", "\\x0a")`). init-escape.test.ts stayed green (3 of 3), and my 2 tab/CR tests failed. commands.ts was restored from a copy afterwards; `git status` showed only the new test file.

## Gaps
- None blocking.
- Q1, info (closed by a2211f7): tab and CR at init level were unpinned, and the existing init-escape tests would pass with an LF-only escape. Now pinned.
- Q2, info (closed by a2211f7): neither criterion 2 test pinned the full stderr structure. Now pinned in the new file.
- Q3, info: the hint text itself is matched only by its `  hint: ` prefix, not its words. That is deliberate: wording is not part of criterion 2.
- Not run: macOS and Node 24.11 (UNKNOWN - verify; the CI matrix covers them).

## Gate
At c9ac112 (production as reviewed) plus the uncommitted new test file, which is the same content as a2211f7:
- `npm ci` exit 0. `npm run lint` (plain `eslint .`) exit 0. `npm run typecheck` exit 0. `npm run build` exit 0.
- `npm test`: 68 files, 1402 of 1402 passed (1399 at c9ac112 plus my 3). Coverage: statements 97.68, branches 93.91, functions 100, lines 98.25; threshold passed.
- vitest JSON: total 1402, passed 1402, failed 0, numPendingTests 0, numTodoTests 0, so N = 0.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings. `node scripts/check-licences.mjs`: ok.
At a2211f7 after the commit: lint 0, typecheck 0, build 0.
- `git merge-tree --write-tree main c9ac112`: tree 90ddb24, no conflicts (matches the engineer's). `git merge-tree --write-tree main HEAD` at a2211f7: tree 39a702b, no conflicts. main is afbe11c.

## Board
Not edited. With PASS and Security/NFR cap-007-sec4 already queued, CAP-007 goes In Review -> In Security/NFR; the Orchestrator makes that move.
