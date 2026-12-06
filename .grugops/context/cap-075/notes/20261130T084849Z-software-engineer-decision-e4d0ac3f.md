---
id: 20261130T084849Z-software-engineer-decision-e4d0ac3f
kind: decision
by: software-engineer
at: 2026-11-30T08:48:49.999Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - K1
supersedes: 
seal: sha256:f00c54c4afae64315dbe88bf844706031fd3788f19c93dc11fb9e813c6e0e73d
---

CAP-075 K1 engineer round (cap-075-dev4, mid). DONE. Branch `grugops/ticket-to-pr-CAP-075`, head 7454167, base 8bf6b59. Plan: Tech Lead note 2d3288b3 (T0-T4). Owner test-integrity sign-off: owner-decisions note 284624a9 item 1.

## Commits (on the branch, in the plan's order)
1. c345074 `chore(merge): CAP-075 merge local main fbe71ac` (T0). Clean merge, no conflict. yaml.ts is untouched by main. Before K1: `npm run lint` green, `vitest run test/core` 102 files, 1784/1784.
2. e1dcfc9 `test(model): CAP-075 K1 red first ...` (T1). Three new files, no existing test edited: `test/core/model/yaml-map-key.test.ts` (M1-M6), `test/core/book/map-key-refusal.test.ts` (B1-B3), `test/core/positions/map-key-version.test.ts` (V1, V2).
3. dab5a87 `fix(model): CAP-075 K1 ...` (T2). `src/core/model/yaml.ts` only: 15 added, 26 removed. `isPair` -> `isCollection`; `ANCHOR_NAME_REJECTED` and the key-anchor path walk deleted; one `Pair` visit directly before `toJS` returns `{ok:false, reason:"a map key is a list or map", line}` (key node's `range[0]`). Doc comment sentence swapped. `git grep` for `ANCHOR_NAME_REJECTED` and `an anchor name in a map key` in src, docs, scripts: 0 hits. `codes.ts`, `docs/commands.md`, `BOOK_PARSE_OPTIONS`, the RangeError-only guard and passes 1-3 unchanged.
4. 7454167 `test(model): CAP-075 K1 owner-signed-off edits ...` (T3). 3 files, edits listed below.

## Deviation from the plan, recorded
Local main moved twice during the subtask. At dispatch it was fbe71ac. Mid-task it was at 8d13e89 (a CAP-009 merge) and my first merge took that. That head had 15 failing core tests: the CAP-009 writer refusal `OUT_OF_BAND_PENDING` / `FILE_MODIFIED` fires before the CAP-075 and CAP-082 tests' expected errors (alias-refusal, positions alias-refusal, key-anchor-version-qe store test, cap082-unlisted, cap082-qe, yaml-tojs-overflow-qe). Main was then reset to fbe71ac (reflog: `reset: moving to fbe71ac`). I reset my branch to 8bf6b59 and redid T0 on fbe71ac, as the plan names. No 8d13e89 commit is in the branch (checked with `merge-base --is-ancestor`). FOR THE ORCHESTRATOR: if CAP-009 is merged to main later, those tests fail on the merged head and need a fix on the CAP-009 side or a re-merge round; this ticket's tests were not changed for it.

## Red-first evidence (head e1dcfc9 = merge + new tests, no K1)
11 failed, 2 passed in the three new files (`vitest run`, `NODE_OPTIONS=--max-old-space-size=4096`, `timeout 300`):
- red: M1 (12 shapes give ok:true), M2 x3 (each R1 shape's child killed at 10 s: 10027, 10025, 10022 ms), M3 and V1 and V2 (`emitWarning` called 1 time), M4 (stderr holds yaml's warning), B1 (CONFIG_INVALID text differs), B2 (same error differs), B3 (message is `the heads file holds a key other than...`, not `is not valid YAML`).
- guards, green before the fix, declared: M5 (order: tag, surrogate, alias, duplicate key) and M6 (still accepted).
- V1 and V2 are red only through the `process.emitWarning` spy: the old code gives the same FILE_MODIFIED from the schema after `toJS`.
- Safety: the R1 shapes ran only in a child with `--max-old-space-size=1024` and a 10 s kill; no `ps` leftovers of mine.

## After K1 (head dab5a87)
`vitest run test/core`: exactly 7 failures, all on the sign-off list: key-anchor-version-qe "fixture guard"; yaml-key-anchor E1, E2, E3, E5, E6; yaml-tojs-overflow D. 1790 passed. M1-M6, B1-B3, V1, V2 all pass.

## Signed-off assertion edits (file, old line at dab5a87, before -> after)
`test/core/model/yaml-key-anchor.test.ts` (item a-e):
- (a) l.14-15 `REASON = "an anchor name in a map key holds whitespace or a control character"` -> `"a map key is a list or map"`. Covers E1 (line stays 1), E2 (25 cases, line stays 1) and E6's config message (line stays 1). No fixture text changed.
- (b) E2 multi-line case (l.45): `line: 4` -> `line: 2`.
- (c) E3 (l.59): ``expect(parseBook(`? &a${NBSP}b [x]\n: 1\n`).ok).toBe(true)`` -> `toEqual({ ok: false, reason: REASON, line: 1 })`. The input text is unchanged (the NBSP stays an escape).
- (d) E3 (l.60): `expect(parseBook("? [&a x]\n: 1\n").ok).toBe(true)` -> `toEqual({ ok: false, reason: REASON, line: 1 })`. E3's first two cases unchanged.
- (e) E5 deleted (old l.81-120, the library-rule oracle), with the `parseDocument` import only it used. E4 unchanged.
- Text only: header comment, describe title, E1 title ("at the key's line"), E3 title.

`test/core/positions/key-anchor-version-qe.test.ts` (item f, g), fixture guard test only:
- (f) l.31-32 `REASON` -> `"a map key is a list or map"` (line unchanged: the `[` is on the anchor's line).
- (g) l.68, the valid-name control: `expect(parseBook(keyAnchorVersion("ZZMARKb").text).ok).toBe(true)` -> `toEqual({ ok: false, reason: REASON, line })`. This is the one flip BA/PM did not name; the owner sign-off covers it (Orchestrator treats it as in scope, reports it to the owner).
- The raw-yaml `toThrow` oracle and the other two tests unchanged. Text only: header comment and the guard test's title.

`test/core/model/yaml-tojs-overflow.test.ts` D (item h):
- l.96 `expect(outcomes).toContain("ok")` removed. Added: `not.toContain("ok")`; `outcomes[0]` (d=100) `toBe("refused:a map key is a list or map")`; `outcomes.at(-1)` (d=400) `toBe("refused:the file is not valid YAML")`; every outcome is one of those two. Kept: `toContain("refused:the file is not valid YAML")` and the no-`threw:` check. Title and one comment re-worded. The 240/245 boundary is not pinned.

Not edited, as the plan says: `yaml-tojs-overflow-qe.test.ts` (QE scan) and `yaml-parse-overflow.test.ts` (F4) pass unchanged; their comments about the old toJS band are now stale (declare in the PR).

## Gate (head 7454167, worktree, Node 26.12.1)
- `npm ci`: ok. `npm run lint`: clean. `npm run typecheck`: clean. `npm run build`: ok.
- `NODE_OPTIONS=--max-old-space-size=4096 npx vitest run --coverage --coverage.reportOnFailure=true`: 185 files, 3682/3682 passed, exit 0, no timeout or retry needed.
- `node scripts/check-licences.mjs`: ok. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings. No skip, no todo added.

## For the PR body
Red tests M1-M4, B1-B3, V1, V2; guards M5, M6; V1 and V2 red only through the spy; E5 removed; flips (c), (d), (g); the D re-base; the QE scan and F4 unedited. Security/NFR re-review before UAT must include `positions diff` (R1 is reachable on main through it).

Not checked: no CLI-level `positions diff` K1 run (not asked; the Security re-review may probe it); the 8d13e89 interaction above is not resolved, only avoided; a cold full-suite run under heavy machine load was not repeated.
