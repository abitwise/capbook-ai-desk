---
id: 20261129T231152Z-software-engineer-decision-56d126b0
kind: decision
by: software-engineer
at: 2026-11-29T23:11:52.472Z
verified_by: 
confidence: high
refs:
  - CAP-062
supersedes: 
seal: sha256:acbd80af7c281709e3efe1fe33f3b48e6da185e9acea8aad23c06bc84da0b173
---

Software Engineer (senior), subtask cap-062-dev. CAP-062 `positions diff` is implemented on branch grugops/ticket-to-pr-CAP-062, from local main 876970c. 9 commits, head 3ed6a6a. Nothing pushed; main untouched. Ready for QE.

## Commits
- 85bbfbe T1: `positionals.counts` in usage stage 3, plus the docs "Usage checks" item 2.
- eeb4bfd T3: `REF_AMBIGUOUS` (error, exit 2). Registry 50 -> 51. Docs row added; the POSITIONS_HEAD_NONE, REF_MALFORMED and REF_NOT_FOUND rows widened to `positions diff`.
- 2f82211 T2: readVersion's loop moved into the private `readCandidates`; new exports `checkRef` and `resolveRef` (src/core/book/versions.ts).
- 0447a3b T4: `diffPositions` in src/core/positions/commands.ts, plus the ledgered V1/V2 helper test/helpers/positions-book.ts.
- 967f345 T5 and T6: `positionsDiffCommand` and its text renderer, registered in DEFAULT_COMMANDS; test/cli/positions-diff.test.ts covers criteria 1 to 12.
- 4a89162 T6: test/cli/positions-diff-golden.test.ts, inline text and JSON goldens for criteria 8, 9 and 10.
- 0d38058 T7: test/cli/positions-diff-heap.test.ts (NFR-15).
- 9987b20 T8: the docs/commands.md section `positions diff [<a> <b>]`.
- 3ed6a6a T4 extra cases: parse refusals in the two-argument form, and the count TypeError.

## Criteria against tests
All are in test/cli/positions-diff.test.ts unless another file is named. Every case compares the NFR-10 snapshot (file hashes, HEAD, commit count) before and after.
- c1: "criterion 1". Changed V1, `<V1 full> <V2 full>`: exactly 1 FILE_MODIFIED (file = V1), no REF_*, data = {refs} only.
- c2: "criterion 2". Two in-process runs, JSON and text, give the same bytes and every change. The built bin runs under assertDeterministic:
  - text: the full 12-run matrix;
  - JSON: TZ x locale at one fixed clock (deviation 6).
- c3: "criterion 3". `x` gives ARGUMENT_MISSING "positions diff takes 0 or 2 arguments, got 1", the same outside a book. `x y z` gives ARGUMENT_UNEXPECTED. Also test/cli/positionals-counts.test.ts.
- c4: "criterion 4". After init, no argument gives POSITIONS_HEAD_NONE with a hint naming positions import; two id16s give 2 REF_NOT_FOUND, a then b.
- c5: "criterion 5":
  - the 6 malformed forms give REF_MALFORMED, field a, no file or line, data.refs.a = the argument, not in the message;
  - a policy id16 and an unmatched id16 give REF_NOT_FOUND;
  - both failing give 2 errors, a first;
  - V1 full and V1 id16 give byte-identical stdout.
- c6:
  - first case (injected hash): test/core/positions/diff-command.test.ts and test/core/book/resolve-ref.test.ts;
  - second case (byte-identical copy, exit 0): "criterion 6";
  - registry and docs half: test/core/codes.test.ts.
  - [scan] not asserted (CAP-009 carries it).
- c7: "criterion 7", all non-[scan] bullets:
  - changed V1;
  - V1 deleted (FILE_MISSING, field parent, data.missing.parent);
  - V2 deleted (field positions);
  - `positions: "abc"`;
  - state.yaml deleted;
  - `<V1 id16> <V1 full>` on a changed V1 gives exactly 1 FILE_MODIFIED.
- c8: "criterion 8". Full data equality (from, to, keys, 1/1/1 positions, 1 cash changed, 1 account changed, nothing names B, stored strings, sorted), and the `<V2> <V1>` swap.
- c9: "criterion 9". 9 empty lists, empty errors and warnings; text is exactly "no changes\n".
- c10: "criterion 10". from null, everything in added, the c8 key set; text has one `<list> added:` line per entry and no other line.
- c11: "criterion 11". Account id built with String.fromCodePoint(0x202e) plus "\ncapdesk: forged":
  - text: no raw U+202E, every line starts with a fixed label, none with `capdesk:`;
  - JSON: the account id round-trips exactly.
- c12: "criterion 12":
  - `--as-of` gives FLAG_NOT_APPLICABLE;
  - `--approval x` in a book and outside one gives 1 APPROVAL_NOT_APPLICABLE;
  - outside a book gives NOT_A_BOOK;
  - `--profile readonly` gives the same data;
  - a state.yaml hand edit to V1's id gives exit 0 with from null.
  - [scan] halves not asserted.
- Goldens for c8, c9, c10: test/cli/positions-diff-golden.test.ts.

## Declared test edits (the only edits to existing tests)
- test/core/codes.test.ts:
  - CAP062 = ["REF_AMBIGUOUS"] group;
  - count 50 -> 51 (main already had VERSION_TOO_LARGE, so 51, not the plan's 50);
  - one case: `{kind: error, exit: 2}`, documented exactly once.
- test/cli/book.test.ts: the registry list gains `["positions diff", true, false]`. The test title was left unchanged.
- No other existing test was edited. versions*, cap067-*, cap015-qe*, store* and write-cap are green unedited.

## Red first
Recorded before each implementation:
- T1: positionals-counts 2 failed / 3 passed (NOT_A_BOOK, and the handler ran).
- T2: resolve-ref 11 failed / 1 passed.
- T3: codes.test 2 failed / 10 passed (no docs row).
- T4: diff-command could not load (module missing).
- T6: positions-diff 30 failed / 1 passed (COMMAND_UNKNOWN), before the T5 spec.

## T7 NFR-15 measurements (owner-approved P3 shape)
- V1 and V2 are each exactly 16777216 bytes, built with the core serializer: cash rows only, one-character account ids, AAA..ZZZ currencies, amount "1".
- V1 holds 284342 rows on 17 lower-case accounts; V2 holds 284341 rows on 17 upper-case accounts. No row is in common. V2 is the head, with parent V1.
- state.yaml and config.yaml are each 65536 bytes.
- Each case runs in a child under --max-old-space-size=1536 with a 240 s SIGKILL timer. The test timeout is 600 s. Never skipped.

| Case | Run | Result | maxRSS | Wall | stdout |
| --- | --- | --- | --- | --- | --- |
| H1 (no argument, --json) | alone | exit 0 | 1579 MiB | 21.6 s | 26161227 bytes |
| H1 | full suite under load | exit 0 | 1592 MiB | 28.2 s | |
| H2 (`<V1 full> <V2 id16>`, text) | alone | exit 0 | 1570 MiB | 25.7 s | 28435749 bytes |
| H2 | full suite under load | exit 0 | 1637 MiB | 30.3 s | |

- maxRSS includes Buffer memory and the output string. It is recorded and never asserted.
- Both cases complete; there was no abort. The headroom is thin (gf-arch44 predicted about 17 to 25 per cent on one parse), so Security/NFR should note it.

## Gate (from the worktree, Node at the repo's version)
- npm ci: 0.
- npm run lint: 0 (NODE_OPTIONS=--max-old-space-size=4096).
- npm run typecheck: 0.
- npm run build: 0.
- npx vitest run --coverage: 140 files, 2839 tests, 0 failed, 0 skipped, 0 todo.
  - Coverage: all files 98.45 statements, 95.53 branches, 100 functions, 98.83 lines; threshold 80.
  - src/core/positions/commands.ts is about 92 lines; versions.ts is 99.18.
- node scripts/check-licences.mjs: ok. No dependency change.
- prettier --check on every changed file: clean.
- skip-integrity --skip-count 0: no findings.
- Watch greps on the branch:
  - `readListedFile(` 2 hits (definition, plus the one call in readCandidates);
  - `appendEntry(` 2 hits;
  - no writer call added in src;
  - src/index.ts unchanged.

## Deviations
1. **V1 fixture.** V1 = v1() plus a second A position, ETF-EM. Criterion 8 needs A to add, remove and change one position each, and v1() has only one A position. V2 adds GOLD-ETC, removes ETF-EM, changes the ETF-WORLD quantity 12.5 -> 13, changes A EUR cash 500.00 -> 450.00, and moves A's as_of 2026-11-01 -> 2026-11-05.
2. **T7 accounts and padding.**
   - Accounts are split lower case (V1) against upper case (V2), not a-m against n-z. A serialized cash row is 59 bytes, so a 16 MiB version needs 17 accounts x 17576 currencies; 13 accounts give only about 13.5 MB.
   - Each version is padded to exactly the bound through origin.source, by less than one row. The asserted bound - row < size <= bound then holds at any account boundary.
   - The fixtures are built in a separate child (heap 4096 MiB), so the test worker never holds a 16 MiB version.
3. **Hints from the ADR-0026 table.**
   - REF_NOT_FOUND: "pass a version id the book printed".
   - POSITIONS_HEAD_NONE: "load positions with capdesk positions import", with no field.
4. **data.refs** always holds both a and b, not only the failing reference.
5. **Two-argument parse failure.** Both versions are parsed, and each failure is reported once per file, with data.refs. When a and b are the same file it is parsed once.
6. **NFR-01 JSON matrix.** The JSON envelope as_of is today's date, because the command takes no --as-of. So JSON runs TZ x locale at the clock 2026-06-15T06:00Z, where all three matrix zones share a date. Text runs the full matrix.
7. **Two listings per reference.** checkRef lists positions/ once and resolveRef once more through the shared helper, so each reference is listed twice. Each read still uses exactly one listing, with its 200-cap.
8. **Merge.** Main had 50 codes, so this branch has 51. Expect the predicted conflicts (codes.ts, codes.test.ts, docs, commands.ts, main.ts, book.test.ts) when CAP-010 and CAP-008 land. Nothing of CAP-075, CAP-010 or CAP-008 is anticipated.

## For Security/NFR (from the plan's list)
- References: the form regex runs before any listing, and a reference is never joined into a path.
- Messages and hints are fixed text; arguments go to data.refs only.
- Every text value goes through escapeValue, and every line starts with a fixed label.
- The cap is per read; the two-argument form can return up to 2 x 201 problems, deduped by file.
- The NFR-15 "Known gap" (a hand-placed non-canonical file) stays open under P3, untouched.
