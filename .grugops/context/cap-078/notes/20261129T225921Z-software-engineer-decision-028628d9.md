---
id: 20261129T225921Z-software-engineer-decision-028628d9
kind: decision
by: software-engineer
at: 2026-11-29T22:59:21.244Z
verified_by: 
confidence: high
refs:
  - CAP-078
supersedes: 
seal: sha256:f28a2e2124ddda0f6dd6f17590de545113a9618e520c85dbbc513f6a4d27189c
---

Software Engineer (mid) hand-off for CAP-078 (subtask cap-078-dev). Branch grugops/ticket-to-pr-CAP-078, from 876970c. Head 1a3bd62. Followed the Tech Lead plan (note 50d9ce89).

## Commits (on 876970c)
- 14531ac test(book): T2 + T3, committed red first (test/core/book/ledger-not-json.test.ts, test/cli/ledger-not-json.test.ts).
- 76e3fed fix(book): T1, src/core/book/ledger.ts parseLedger only.
- 1a3bd62 test(book): the two new test files made to typecheck under noUncheckedIndexedAccess (no behaviour change; see Deviation).
Files changed: 3 (1 src, 2 new tests). No existing test edited. No dependency change.

## T1
`let entry: Partial<LedgerEntry> | null;` then `try { entry = JSON.parse(line, <same reviver>) as ...; } catch { entry = null; }`. The existing shape check then throws the existing `ledger: line <n> is not an entry`. One throw site, one copy of the text. No `cause`, no new class, nothing of the SyntaxError. The try wraps only JSON.parse. The reviver body, `wellFormed` and the shape check are unchanged. A one-line comment says why.

## Criteria against tests
- C1 (criterion 1): ledger-not-json.test.ts, 6 cases = (a) QQSECRET-A, (b) valid entry + ZZTAIL, (c) cut object ZZTRUNC, each at line 1 and line 2 of a 3-line chain. Asserts exact message, not a SyntaxError, `cause` undefined, no marker in `stack` or any own property (getOwnPropertyNames).
- C2 (criterion 2): same file, makeBook(), line 2 rewritten with writeFileSync, readLedger(root) throws exactly `ledger: line 2 is not an entry`; no QQSECRET-A in message or stack.
- C3 (criterion 3): test/cli/ledger-not-json.test.ts, test-only write command `ledger write` (opensBook, mutates, applyChanges) passed as `[...DEFAULT_COMMANDS, spec]` to run(). Text mode: exit 1, stderr has INTERNAL_ERROR and the fixed text, 0 marker in stdout+stderr. --json: exit 1, errors deep-equal `[{code:"INTERNAL_ERROR", message:"ledger: line 2 is not an entry"}]`, 0 marker. Both modes (NFR-10): notes/a.txt absent, .capdesk/lock absent, ledger bytes equal, and the whole book snapshot (files, HEAD, commit count) equal.
- C4 (criterion 4): the 3 guards in the core file (valid 3-line ledger toEqual the entries; "" gives []; unterminated line gives `ledger: the last line is not terminated`). Green before and after. Every existing test passes unedited.

## Red first
On 876970c (the tests committed, src not yet changed): `Test Files 2 failed, Tests 9 failed | 3 passed (12)`. The 9 reds are C1 x6, C2, C3 text, C3 --json. The 3 passes are the C4 guards. Failures were on the message: `Unexpected token 'Q', "QQSECRET-A-m…"` for (a) (C1, C2, and the marker in the CLI text), `Unexpected non-whitespace character a…` for (b), `Unterminated string in JSON at positi…` for (c), and `expected 'capdesk: INTERNAL_ERROR: Unexpected t…' to contain 'ledger: line 2 is not an entry'` at the CLI. After 1a3bd62's test edit I re-ran the same tests against 876970c's ledger.ts (restored it afterwards): again 9 failed | 3 passed. After T1: 12 passed (12).

## Gate (Node 26, Linux, worktree)
- npm ci: ok. npm run lint: the plan's `npx eslint . --ignore-pattern '.claude/'` form (worktrees exist), exit 0.
- npm run typecheck: exit 0 (after 1a3bd62). npm run build: exit 0.
- `npx vitest run --coverage`: exit 0; Test Files 136 passed (136); Tests 2790 passed (2790) = 2778 baseline + 12 new, 0 failed. Coverage report printed: All files 98.45 % stmts / 95.33 % branch / 100 % funcs / 98.81 % lines. Threshold met.
- node scripts/check-licences.mjs: exit 0.
- prettier --check on the 3 changed files: clean.
- Skip count: JSON reporter gives numPendingTests 0 + numTodoTests 0 = N 0. `skip-integrity.js .grugops/test-skips.md --skip-count 0`: exit 0, "No findings". N unchanged.

## Deviation
- The first version of the tests failed `npm run typecheck` (noUncheckedIndexedAccess: `readLedger(root)[0]` and `chain(1)[0]` are possibly undefined). Fixed in 1a3bd62 without changing what is asserted: the genesis line in C2/C3 is now read as raw text with readFileSync (same bytes as the entryLine of the first entry), and the C4 unterminated case builds its line with `chain(1).map(validLine).join("")`. The red run was repeated after this.
- T1 indentation: the reviver body is unchanged, but it sits one level deeper inside the try, so its lines are re-indented (prettier). Its text and logic are the same.
- C3 argv: the command name has two words, so argv is `["ledger", "write", "--book", root]`, like `["plain", "write", ...]` in book-qe3.test.ts.

## Security/NFR items the plan lists (my evidence)
1. Thrown value: C1 checks message, stack, cause and every own property, for all 3 cases: none holds the marker. CLI stdout+stderr (stack lines included) hold 0 markers.
2. The try wraps only JSON.parse. The CAP-072 surrogate tests (ledger-surrogate*.test.ts) pass unedited, same text and `<n>`.
3. The bare catch maps any throw from JSON.parse or its reviver to `not an entry`. I found two sources: a SyntaxError and a RangeError from a deeply nested line. The reviver itself only sets a flag and cannot throw. Both are refusals with a fixed message. I did not probe a deep-nesting line; this is by reading, not by running.
4. NFR-10: C3 asserts no file, no lock, ledger bytes and the full book snapshot unchanged, in both modes.
5. writer readsBack unchanged (catch returns false); writer tests pass unedited.
6. NFR-14: 0 ledger bytes in any message, text and --json. R-076-2 can be closed as fixed.
7. R-076-1, R-064-2b, R-076-3 untouched.
Nothing was left running. The note is not committed.
