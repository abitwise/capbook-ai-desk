---
id: 20261129T192756Z-software-engineer-decision-f3fc88ed
kind: decision
by: software-engineer
at: 2026-11-29T19:27:56.417Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:037df3fc7146bd03771dccfe14b923e730fbc1f33e1ffd9b85a76288ead248c8
---

# CAP-075 dev result (cap-075-dev, mid)

Branch `grugops/ticket-to-pr-CAP-075`, head 3cbbcb9, from local main a5ee32c. Plan: Tech Lead note 38d5c3a4, T1-T5. Nothing pushed, main untouched.

## Commits (red first)
- 3f6dce6 test: three new files, no existing test edited. 12 of 21 tests red at a5ee32c (7 of 13 model, 3 of 4 book, 2 of 4 positions).
- acecd74 test: the declared yaml.test.ts tightening (own commit message). Red at a5ee32c (1 failed, 15 passed in that file).
- 3cbbcb9 fix: `src/core/model/yaml.ts` only. T1.

## Declared test change (test integrity)
`test/core/model/yaml.test.ts`, test "refuses an alias bomb instead of expanding it" (line 79). Only the assertion at line 84 changes:
- before: `expect(parseBook(text)).toMatchObject({ ok: false });`
- after: `expect(parseBook(text)).toEqual({ ok: false, reason: "YAML aliases (*name) are not allowed", line: 2 });` (prettier lays it over 5 lines; diff is +5 -1).
A tightening only. Name, fixture and all other lines unchanged. Needs the usual human test-integrity ack.
Pinned tests byte-unchanged and green: yaml-surrogate.test.ts, yaml-surrogate-qe.test.ts, yaml.test.ts:73 merge-key case. The diff vs a5ee32c touches only: yaml.ts, yaml.test.ts (that hunk), and the three new test files.

## T1 (yaml.ts)
A third `visit` pass after the surrogate pass: first `Alias` recorded, BREAK; returns `{ok:false, reason:"YAML aliases (*name) are not allowed", line}` (same offset-undefined shape as the other passes); the "too many aliases" try/catch is removed (`return { ok: true, value: doc.toJS() }`); one doc-comment sentence added. No seam, option or export. Order stays tag/merge, surrogate, alias, toJS.

## Criteria against tests
- C1 `test/core/model/yaml-alias-refusal.test.ts` (exact toEqual): map value line 2; flow seq line 3; two aliases line 2; alias as map key line 2; unresolved `a: *nope` line 1; anchor without alias ok `{a:1,b:2}`; the :79 bomb (also in yaml.test.ts:84) alias reason line 2; `secretname` absent; CAP-072 surrogate case line 1; tag case line 1; merge case line 3; extra order pin (alias then surrogate) gives surrogate at line 3 (gf-arch43).
- C5c same file: shared object stringified writes no anchor and reads back ok.
- C2 `test/core/book/alias-refusal.test.ts`: `loadConfig` exactly 1 CONFIG_INVALID, file `.capdesk/config.yaml`, line 6, no field, message with the fixed alias reason; `applyChanges` returns the same error, build never called, `snapshot` (files, HEAD, commits) unchanged.
- C3 same file: `readHeads` on `policy: &ZZMARK null\npositions: *ZZMARK\n` gives ok false, 1 FILE_MODIFIED, `.capdesk/state.yaml`, "the heads file is not valid YAML", no field, no line.
- C5a same file: config, state, instruments.yaml, unknowns.yaml from `init` parse ok.
- C4 `test/core/positions/alias-refusal.test.ts`: version from `serializeVersion` with two USD cash rows rewritten `&ZZMARK "USD"` / `*ZZMARK`, named from its own SHA-256, head set in state.yaml. `readVersion` ok (hash check passes), `parseVersion` gives exactly 1 FILE_MODIFIED naming the file, "the stored version is not a valid position version", no field, no line. `storeScopedVersion` returns the same single error (warnings []) and the book snapshot is unchanged. A guard test checks the fixture has one anchor and one alias and that un-aliasing it parses.
- C5b same file: a version written by `storeScopedVersion` reads back through `readVersion` and `parseVersion` ok.
- C6: no `ZZMARK` in `JSON.stringify(result)` in the C2, C3, C4 tests.

## Gate (Node, Linux, in the worktree, after npm ci)
- `npm ci` 0 (esbuild install-script warning only); `npm run lint` 0 (plain `eslint .`, no ignore pattern needed); `npm run typecheck` 0; `npm run build` 0.
- `npx vitest run --coverage` exit 0: 498 files, 2458 tests, 2458 passed, 0 failed, 0 pending, 0 todo. Coverage report printed: All files 98.26 stmts, 94.76 branch, 100 funcs, 98.67 lines; yaml.ts 100 / 84.21 / 100 / 100 (uncovered branches are the offset-undefined arms). No timeouts, no re-runs.
- `node scripts/check-licences.mjs` 0 ("ok (package-lock.json)").
- `prettier --check` on the 5 changed files: clean.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings", exit 0. Skip count 0 (pending + todo = 0 from the json run).

## Deviations
None from T1-T5. Notes: the unresolved-alias case `a: *nope` is an added case (now the alias reason at line 1, as the plan prechecked); the 5c test also asserts no `&` or `*` in the written text. The CAP-010 branch was not touched; it rebases onto this yaml.ts.
