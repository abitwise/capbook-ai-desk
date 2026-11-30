---
id: 20261130T213332Z-software-engineer-decision-314ee231
kind: decision
by: software-engineer
at: 2026-11-30T21:33:32.120Z
verified_by: 
confidence: high
refs:
  - CAP-107
supersedes: 
seal: sha256:270dc43a191a41b020af5f37b2d99478a21208004d82797430119e5c3aaf2ca3
---

Engineer note, CAP-107 (cap-107-dev), 2026-11-30. Branch grugops/ticket-to-pr-CAP-107 from base 569920f (origin/main). Head 734e6c4. Status: DONE, ready for review. Nothing pushed, main untouched.

Commits (each ends Co-Authored-By: Claude Opus 5.5):
- a0f5b79 test: Part A red (A1, A2, A4), new test/cli/cap107-replace-refs.test.ts.
- 566d7bf feat: Part A fix. src/cli/index.ts one line `process.env.GIT_NO_REPLACE_OBJECTS = "1"` after the GIT_NO_LAZY_FETCH line, with a comment naming ADR-0004 gf-arch69; docs/commands.md one doctor sentence naming `git --no-replace-objects show HEAD:<path>`.
- 86b811b test: Part B red (B1-B6), new test/cli/cap107-chain-hint.test.ts.
- 734e6c4 fix: Part B, ONE commit. scan.ts CHAIN_HINT (one literal), docs hint line (now :131) and Recovery bullet (:206), and E-1..E-5 value-only. Part B can be dropped by reverting 86b811b and 734e6c4 without touching Part A.

Red runs on the base (before each fix):
- Part A file: 3 failed, 0 passed (A1 init exits 0 on the base while the replace ref count is already 1; A2 a log line is not 1; A4 docs lack the string).
- Part B file: 8 failed, 3 passed. Passing guards: B2 (two tests), B4. Failing: B1 (2), B3 (doctor, adopt, applyChanges), B5, B6 (2).
Green after the fix: Part A 3 of 3; Part B 11 of 11. Fix commit 734e6c4 also changed two things in my own new B test (not existing tests): B3's no-write check uses `snapshot` from test/helpers/book.ts (content hashes, HEAD, commit count) instead of `fullSnapshot` (which includes the .capdesk mtime that a refused write's lock changes), and B6 selects the hint-list line with `- \`CHAIN_BROKEN\` (\`file:` (another line of the docs starts with `- \`CHAIN_BROKEN\``). Both are test-side faults of the red commit, not weaker assertions.

B3 fixture: the PLANNED form worked. `capdesk init --json` through the built CLI into an empty repository, pre-commit hook (cp ledger out, `sed '1s/^/ /'` onto disk, `git add -f`, cp true ledger back, touch marker outside the book). Fallback not used. Outcomes pinned on the base (measured, and unchanged by the fix except the hint):
- the committing init exits 0 (B4) and the marker exists;
- doctor exits 2 with exactly one error: CHAIN_BROKEN, file .capdesk/ledger.jsonl, line 1, message "the ledger chain is broken at this line";
- `ledger adopt strategy.md --approval ... --json` through the CLI exits 2, errors exactly that same CHAIN_BROKEN (same message, line 1), no OUT_OF_BAND_PENDING in errors; HEAD, commit count and file hashes unchanged;
- guarded in-process `applyChanges`: ok false, errors exactly that CHAIN_BROKEN, nothing written.
Message and line equal the base (B3 requirement); only `hint` differs.

Criteria:
- A1, A2, A4, B1, B3: red first, then green (above). A3: `git diff 569920f..566d7bf --stat -- src/core` is empty; gitRead/git() untouched. A5: 0 existing lines edited by Part A (the Part A diff touches 3 files, no existing test line); the suite was run once on the final head only, not separately on 566d7bf. B2: new hint has no path text besides .capdesk/ledger.jsonl and no `ledger adopt`; cap097-adopt-untracked count-of-four pin passes unedited; OUT_OF_BAND_PENDING hint pinned in the new test. B5: `git grep -n` of the old literal under src, test, docs finds 0 lines (new test builds it from two halves). B6: docs line and Recovery bullet pass; test/cli/cap097-docs.test.ts passes unedited.
- Existing assertions changed: only E-1 doctor.test.ts:227, E-2 doctor.test.ts:375, E-3 out-of-band-read.test.ts:164, E-4 rule-f.test.ts:48 (the CHAIN_HINT constant's value line; :47 is `const CHAIN_HINT =`), E-5 scan.test.ts:357. Each is the old literal replaced by the new one, nothing else (verified from the diff: 6 lines removed in test/, all the old literal).
- Skips: none added. No registry row.

Gates on head 734e6c4 (non-root, node --max-old-space-size=4096): npm ci ok; npm run lint, typecheck, build exit clean; node scripts/check-licences.mjs ok; gate-form vitest with coverage + skip-guard + json: 7635 total, 7635 passed, 0 failed, 0 pending, 0 todo (success true), coverage 99.03% lines; skip-integrity.js with --skip-count 0: "No findings." exit 0.
`npm test` alone: first run 1 failed of 7635, the known load flake test/cli/doctor.test.ts "install list shape" (INSTALL_DRIFT naming install.json only) timing out at 5000 ms at host load average about 14; it was the only failure. Re-ran that test alone: 2 passed. Second `npm test`: 250 of 250 files, 7635 of 7635 tests passed, exit 0. Test not edited (CAP-108 owns it).

Note for review: owner note f620ae8d signs E-1..E-5 at cc76770 numbers; E-1/E-2 sit at :227/:375 on 569920f, same literal, same tests. No other existing line moved.
