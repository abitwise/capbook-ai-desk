---
id: 20261130T091734Z-software-engineer-decision-d4a9e8a7
kind: decision
by: software-engineer
at: 2026-11-30T09:17:34.409Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - CAP-009
supersedes: 
seal: sha256:2315b38ec6b0015a1588e6cb393f8e910ed6bf41d3b9ac2db0fccdcbcf295c12
---

Software Engineer (mid), subtask cap-075-dev5, 2026-11-30. CAP-075 integration round with local main 3a993f2 (CAP-009). Branch grugops/ticket-to-pr-CAP-075, 21c26cc -> c2f325a (merge 1340926, then c2f325a). Not pushed; main untouched.

## Merge
- 1340926: `git merge main` (3a993f2) into the ticket branch. No textual conflict.

## Discovery run (after merge, before any edit)
8 files failed, 19 tests (3837 passed of 3856). Root cause, all 19: CAP-009's step 2a scan (writes) or read-side scan (positions diff) met the hand-placed file first (FILE_MODIFIED on config.yaml/state.yaml, FILE_UNTRACKED on a hand-placed positions/ file, plus OUT_OF_BAND_PENDING) before the K1 / alias check the test proves. No assertion was changed; every fix is the fixture. Product behaviour is right (ADR-0011).

## Adapted fixtures (commit c2f325a; all use `recordHandEdit`, the 7fdd0ffa / 55bc3fc9 / ba71fc35 precedent)
- test/cli/positions-diff-map-key-qe.test.ts (12 tests: P1 x3, P2 x3, P3 x3, P4 x3). After each hand placement, `recordHandEdit(root, CONFIG)` (P1), `(root, STATE)` (P2), `(root, v.file, STATE)` (P3), `(root, v.file)` (P4). Why: the read-side scan put OUT_OF_BAND_PENDING warnings in the envelope (`expectFastRefusal` asserts warnings []), and in P2/P3 refused first. Recording is before `snapshot(root)`, so "book unchanged" still means the command wrote nothing. The scan only hashes bytes, so recording an R1 file is hang-free.
- test/core/book/map-key-refusal.test.ts B2 (the `keyedConfigBook` helper records CONFIG; B1 and B3 unaffected). Why: step 2a refused with FILE_MODIFIED before step 1's config check.
- test/core/book/alias-refusal.test.ts "the same error stops a write at step 1": records CONFIG. Same reason.
- test/core/book/alias-refusal-qe.test.ts "storeScopedVersion on an aliased state.yaml": records STATE. Same reason (step 2a refused before the store's state read).
- test/core/positions/alias-refusal.test.ts, key-anchor-version-qe.test.ts, map-key-version.test.ts (V2): `storeScopedVersion on that head`: records the hand-placed version file and state.yaml. Why: step 2a FILE_UNTRACKED on the version, FILE_MODIFIED on state.
- test/core/model/yaml-tojs-overflow-qe.test.ts (child script, 61 depths): after each pair of hand writes, the child appends one "test record" ledger entry for config.yaml and state.yaml through dist/core/book/ledger.js (appendEntry, bareSha256, makeEntry, readLedger; same as test/helpers/book.ts recordHandEdit and the positions-diff-heap builder child). Why: `write` returned FILE_MODIFIED,FILE_MODIFIED (scan) instead of CONFIG_INVALID.
- Each file's import line gained `recordHandEdit` (the only removed lines in the diff are those import lines). No expected value changed. No assertion proposal needed.

## K1-cut proof (R1 tests prove K1)
- With the K1 pass in src/core/model/yaml.ts disabled (condition `isCollection(pair.key) && Math.random() < 0`), built, then `NODE_OPTIONS=--max-old-space-size=4096 timeout 300 npx vitest run` on positions-diff-map-key-qe, map-key-refusal, map-key-version, key-anchor-version-qe: all 12 positions-diff-map-key-qe tests (P1..P4 x block/implicit/ownerFlow) went red with "killed after ~10010 ms: expected 'SIGTERM' to be null" in their capped (1 GiB heap, 10 s kill) children; 3 key-anchor-version-qe tests also went red. So the refusal in each now comes from K1, not from CAP-009's scan. Before the fixture fix those 12 failed on the scan instead.
- Restored from a saved copy, rebuilt; `git diff 21c26cc -- src` shows only the comment edits below. No process left from this: `ps` shows no dist/cli or vitest process.
- The K1-cut run used only the tests' own capped children for R1 shapes; no R1 shape ran in the test process or a bare `node -e`.

## QE G4 (comment-only, src/core/model/yaml.ts)
- The catch comment no longer names "a deep map used as a key" as a toJS overflow source; it says deeply nested values, and that a collection used as a key is refused by K1 before any value is built.
- The parseBook doc comment: "The caller decodes the bytes (fatal UTF-8) first." moved to the second sentence; the alias sentence and the K1 sentence now sit together. One over-long line rewrapped. No code change.
- Security note: src changes since 21c26cc are comment-only (git diff 21c26cc -- src shows only comment lines in yaml.ts), so a Security review at 21c26cc carries. The merge brought in CAP-009's src, which Security reviewed on CAP-009 (7f98d52).

## Gate at c2f325a (worktree)
- npm ci ok (esbuild postinstall held by install-scripts policy, no effect). npm run lint 0, typecheck 0, build 0.
- npx vitest run --coverage --coverage.reportOnFailure=true: 202 files, 3856/3856 passed, 0 skipped. Statements 98.4%, branches 94.82%, functions 99.72%, lines 98.99%. Load average 3 to 14 at start; no load-sensitive timeout, so no single-file re-run was needed. The stray "fatal: not a git repository" line in the output is from a test's temp dir, not a failure.
- node scripts/check-licences.mjs: ok. skip-integrity --skip-count 0: no findings, exit 0. prettier clean on every touched file.

Not checked: the K1-cut proof ran four test files, not the whole suite; yaml-tojs-overflow-qe has no heap-capped child, so it was not run with K1 cut (it is not an R1 hang test).
